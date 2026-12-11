#!/usr/bin/env node
// Independent preprod verifier for RIFT.
//
// This script does not import RiftContract, Mesh, or any code from
// off-chain/src. It talks to the chain directly (Blockfrost-compatible REST
// API) and decodes the inline datum's CBOR bytes by hand, against the fixed
// RiftDatum shape documented in on-chain/validators/rift.ak. The point is
// that a judge does not have to trust this repository's own library code to
// know what state the deployed asset is actually in -- only the ledger and
// ~150 lines of CBOR parsing anyone can read in five minutes.
//
// Usage:
//   BLOCKFROST_PROJECT_ID=<id or full base URL> node scripts/verify-preprod.mjs \
//     --address addr_test1wp50qtknllvfylue79a52vngxnycv288t2v42a7xdxlflasfnhamr \
//     --unit 68f02ed3ffd8927f99f17b45326834c98628e75a995577c669be9ff652696674486f757365303031 \
//     [--tx <hash> ...]
//
// With one or more --tx, each is also fetched and reported (block, slot,
// valid_contract) so the full transaction sequence can be checked against
// the ledger in one run, not just the current resting state.

const AssetStateByTag = ["Active", "UnderReview", "Impaired"];

function parseArgs(argv) {
  const out = { tx: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--address") out.address = argv[++i];
    else if (a === "--unit") out.unit = argv[++i];
    else if (a === "--tx") out.tx.push(argv[++i]);
    else if (a === "--blockfrost") out.blockfrost = argv[++i];
    else throw new Error(`Unrecognized argument: ${a}`);
  }
  return out;
}

function baseUrl(projectIdOrUrl) {
  if (!projectIdOrUrl) {
    throw new Error(
      "Provide a Blockfrost preprod project id or base URL via --blockfrost or BLOCKFROST_PROJECT_ID.",
    );
  }
  if (projectIdOrUrl.startsWith("http")) return projectIdOrUrl.replace(/\/$/, "");
  return `https://cardano-preprod.blockfrost.io/api/v0`;
}

function headers(projectIdOrUrl) {
  // A bare Blockfrost project id authenticates via the project_id header. A
  // full Demeter (or other Blockfrost-compatible) URL already carries its
  // own auth in the path/host, so no header is sent.
  if (projectIdOrUrl.startsWith("http")) return {};
  return { project_id: projectIdOrUrl };
}

async function getJson(url, hdrs) {
  const res = await fetch(url, { headers: hdrs });
  if (!res.ok) {
    throw new Error(`${url} -> HTTP ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

// --- Minimal CBOR reader -----------------------------------------------
//
// Covers exactly what Plutus Data needs: unsigned/negative integers, byte
// strings (definite and indefinite/chunked), arrays (definite and
// indefinite), and tags (Plutus constructor encoding: 121-127 for
// constructor index 0-6, tag 102 wrapping [index, fields] for index >= 7).
// No maps, no floats, no text strings -- RiftDatum and the credit gate's
// unit datum never use them.

function readLength(buf, offset, ai) {
  if (ai < 24) return [ai, offset];
  if (ai === 24) return [buf.readUInt8(offset), offset + 1];
  if (ai === 25) return [buf.readUInt16BE(offset), offset + 2];
  if (ai === 26) return [buf.readUInt32BE(offset), offset + 4];
  if (ai === 27) return [buf.readBigUInt64BE(offset), offset + 8];
  if (ai === 31) return [null, offset]; // indefinite
  throw new Error(`Unsupported additional info ${ai} at offset ${offset}`);
}

function decodeCbor(buf, offset = 0) {
  const initial = buf.readUInt8(offset);
  const major = initial >> 5;
  const ai = initial & 0x1f;
  offset += 1;

  if (major === 0) {
    const [len] = readLength(buf, offset, ai);
    const size = ai < 24 ? 0 : ai === 24 ? 1 : ai === 25 ? 2 : ai === 26 ? 4 : 8;
    return { value: { kind: "int", value: BigInt(len) }, offset: offset + size };
  }

  if (major === 2) {
    const [len, afterLen] = readLength(buf, offset, ai);
    if (len === null) {
      // Indefinite byte string: a sequence of definite chunks, terminated by 0xff.
      let chunks = [];
      let o = afterLen;
      while (buf.readUInt8(o) !== 0xff) {
        const chunkHead = buf.readUInt8(o);
        const chunkMajor = chunkHead >> 5;
        const chunkAi = chunkHead & 0x1f;
        if (chunkMajor !== 2) throw new Error("Expected byte-string chunk");
        const [chunkLen, afterChunkLen] = readLength(buf, o + 1, chunkAi);
        chunks.push(buf.subarray(afterChunkLen, afterChunkLen + chunkLen));
        o = afterChunkLen + chunkLen;
      }
      return { value: { kind: "bytes", value: Buffer.concat(chunks) }, offset: o + 1 };
    }
    return {
      value: { kind: "bytes", value: buf.subarray(afterLen, afterLen + len) },
      offset: afterLen + len,
    };
  }

  if (major === 4) {
    const [len, afterLen] = readLength(buf, offset, ai);
    const items = [];
    let o = afterLen;
    if (len === null) {
      while (buf.readUInt8(o) !== 0xff) {
        const r = decodeCbor(buf, o);
        items.push(r.value);
        o = r.offset;
      }
      return { value: { kind: "array", value: items }, offset: o + 1 };
    }
    for (let i = 0; i < Number(len); i++) {
      const r = decodeCbor(buf, o);
      items.push(r.value);
      o = r.offset;
    }
    return { value: { kind: "array", value: items }, offset: o };
  }

  if (major === 6) {
    const [tag, afterTag] = readLength(buf, offset, ai);
    const tagNum = Number(tag);
    if (tagNum >= 121 && tagNum <= 127) {
      const inner = decodeCbor(buf, afterTag);
      return {
        value: { kind: "constr", index: tagNum - 121, fields: inner.value.value },
        offset: inner.offset,
      };
    }
    if (tagNum === 102) {
      const inner = decodeCbor(buf, afterTag); // array [index, fields-array]
      const [indexData, fieldsData] = inner.value.value;
      return {
        value: { kind: "constr", index: Number(indexData.value), fields: fieldsData.value },
        offset: inner.offset,
      };
    }
    throw new Error(`Unsupported CBOR tag ${tagNum}`);
  }

  throw new Error(`Unsupported CBOR major type ${major} at offset ${offset - 1}`);
}

function decodePlutusData(hex) {
  const buf = Buffer.from(hex, "hex");
  const { value, offset } = decodeCbor(buf, 0);
  if (offset !== buf.length) {
    throw new Error(`Trailing bytes after decoding datum (${offset}/${buf.length})`);
  }
  return value;
}

// --- RiftDatum decoding ---------------------------------------------------

function decodeRiftDatum(hex) {
  const data = decodePlutusData(hex);
  if (data.kind !== "constr" || data.index !== 0 || data.fields.length !== 6) {
    throw new Error("Datum does not match the RiftDatum shape (constructor 0, 6 fields)");
  }
  const [assetId, state, evidenceHash, requestedState, confirmed, deadline] = data.fields;
  const assetState = (f) => {
    if (f.kind !== "constr" || f.fields.length !== 0) throw new Error("Malformed AssetState field");
    return AssetStateByTag[f.index] ?? `unknown(${f.index})`;
  };
  return {
    assetId: assetId.value.toString("utf8"),
    state: assetState(state),
    evidenceHash: evidenceHash.value.toString("utf8"),
    requestedState: assetState(requestedState),
    confirmed: confirmed.index === 1,
    challengeDeadline: deadline.value,
  };
}

// --- Main ------------------------------------------------------------------

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const projectIdOrUrl = args.blockfrost ?? process.env.BLOCKFROST_PROJECT_ID;
  const api = baseUrl(projectIdOrUrl);
  const hdrs = headers(projectIdOrUrl);

  if (!args.address || !args.unit) {
    throw new Error("Both --address and --unit are required.");
  }

  console.log("RIFT independent preprod verifier");
  console.log("==================================");
  console.log(`Script address : ${args.address}`);
  console.log(`Asset unit     : ${args.unit}`);
  console.log(`Chain endpoint : ${api}`);
  console.log();

  const utxos = await getJson(`${api}/addresses/${args.address}/utxos`, hdrs);
  const matching = utxos.filter((u) => u.amount.some((a) => a.unit === args.unit));

  if (matching.length === 0) {
    console.log("No live UTxO at this address currently holds the given asset unit.");
    console.log("Either it was never registered here, or the asset moved/was consumed.");
    process.exitCode = 1;
    return;
  }
  if (matching.length > 1) {
    console.log(`WARNING: ${matching.length} live UTxOs hold this unit at this address.`);
    console.log("That should not happen for a correctly functioning state NFT.");
  }

  for (const utxo of matching) {
    console.log(`Producing tx   : ${utxo.tx_hash}#${utxo.output_index}`);
    if (!utxo.inline_datum) {
      console.log("  No inline datum present -- cannot decode state.");
      continue;
    }
    const datum = decodeRiftDatum(utxo.inline_datum);
    console.log(`  asset_id            : ${datum.assetId}`);
    console.log(`  state               : ${datum.state}`);
    console.log(`  evidence_hash       : ${datum.evidenceHash || "(empty)"}`);
    console.log(`  requested_state     : ${datum.requestedState}`);
    console.log(`  confirmed           : ${datum.confirmed}`);
    console.log(
      `  challenge_deadline  : ${datum.challengeDeadline} ` +
        (datum.challengeDeadline > 0n
          ? `(${new Date(Number(datum.challengeDeadline)).toISOString()})`
          : "(unset)"),
    );
  }

  if (args.tx.length > 0) {
    console.log();
    console.log("Transaction history");
    console.log("--------------------");
    for (const hash of args.tx) {
      try {
        const tx = await getJson(`${api}/txs/${hash}`, hdrs);
        console.log(
          `${hash}: block ${tx.block_height}, slot ${tx.slot}, ` +
            `valid_contract=${tx.valid_contract}, fees=${tx.fees} lovelace`,
        );
      } catch (e) {
        console.log(`${hash}: lookup failed -- ${e.message}`);
      }
    }
  }
}

main().catch((e) => {
  console.error(`Verification failed: ${e.message}`);
  process.exitCode = 1;
});
