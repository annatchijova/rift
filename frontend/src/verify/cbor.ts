// Minimal CBOR reader for Plutus Data, written for the browser.
//
// This is a port of the reader in scripts/verify-preprod.mjs. Like that
// script, nothing under src/verify imports RiftContract, Mesh or any code from
// the off-chain library: the point of the verifier is that a reviewer does not
// have to trust this repository's own library to learn what state a deployed
// asset is in.
//
// Covers exactly what RiftDatum needs: unsigned integers, byte strings
// (definite and indefinite/chunked), arrays (definite and indefinite) and
// tags (Plutus constructor encoding: 121-127 for constructor index 0-6, tag
// 102 wrapping [index, fields] for index >= 7). No negative integers, no
// maps, no text strings, no floats, no bignums: input that uses them is
// rejected with an error instead of being guessed at.

export type PlutusData =
  | { kind: "int"; value: bigint }
  | { kind: "bytes"; value: Uint8Array }
  | { kind: "array"; value: PlutusData[] }
  | { kind: "constr"; index: number; fields: PlutusData[] };

export class CborError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CborError";
  }
}

// The datum comes from an endpoint the verifier does not control, so nesting
// is bounded instead of being allowed to exhaust the call stack.
const MAX_DEPTH = 32;

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) {
    throw new CborError("Datum is not a hex string of whole bytes");
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (const b of bytes) out += b.toString(16).padStart(2, "0");
  return out;
}

interface Decoded<T> {
  value: T;
  offset: number;
}

function need(buf: Uint8Array, offset: number, count: number): void {
  if (offset + count > buf.length) {
    throw new CborError(`Unexpected end of input at offset ${offset}`);
  }
}

// Reads the argument of a CBOR head. `null` means indefinite length.
function readArgument(buf: Uint8Array, offset: number, ai: number): Decoded<bigint | null> {
  if (ai < 24) return { value: BigInt(ai), offset };
  if (ai === 31) return { value: null, offset };
  const size = ai === 24 ? 1 : ai === 25 ? 2 : ai === 26 ? 4 : ai === 27 ? 8 : 0;
  if (size === 0) {
    throw new CborError(`Unsupported additional info ${ai} at offset ${offset - 1}`);
  }
  need(buf, offset, size);
  let value = 0n;
  for (let i = 0; i < size; i++) value = (value << 8n) | BigInt(buf[offset + i]);
  return { value, offset: offset + size };
}

function readLength(buf: Uint8Array, offset: number, value: bigint): number {
  if (value > BigInt(buf.length)) {
    throw new CborError(`Unexpected end of input at offset ${offset}`);
  }
  return Number(value);
}

function concat(chunks: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

function decodeItem(buf: Uint8Array, start: number, depth: number): Decoded<PlutusData> {
  if (depth > MAX_DEPTH) throw new CborError(`Nesting deeper than ${MAX_DEPTH} levels`);
  need(buf, start, 1);
  const initial = buf[start];
  const major = initial >> 5;
  const ai = initial & 0x1f;
  const arg = readArgument(buf, start + 1, ai);

  if (major === 0) {
    if (arg.value === null) throw new CborError(`Malformed integer at offset ${start}`);
    return { value: { kind: "int", value: arg.value }, offset: arg.offset };
  }

  if (major === 2) {
    if (arg.value === null) {
      // Indefinite byte string: definite-length chunks, terminated by 0xff.
      const chunks: Uint8Array[] = [];
      let o = arg.offset;
      for (;;) {
        need(buf, o, 1);
        if (buf[o] === 0xff) break;
        const head = buf[o];
        const chunkArg = readArgument(buf, o + 1, head & 0x1f);
        if (head >> 5 !== 2 || chunkArg.value === null) {
          throw new CborError(`Expected a definite byte-string chunk at offset ${o}`);
        }
        const len = readLength(buf, chunkArg.offset, chunkArg.value);
        need(buf, chunkArg.offset, len);
        chunks.push(buf.subarray(chunkArg.offset, chunkArg.offset + len));
        o = chunkArg.offset + len;
      }
      return { value: { kind: "bytes", value: concat(chunks) }, offset: o + 1 };
    }
    const len = readLength(buf, arg.offset, arg.value);
    need(buf, arg.offset, len);
    return {
      value: { kind: "bytes", value: buf.slice(arg.offset, arg.offset + len) },
      offset: arg.offset + len,
    };
  }

  if (major === 4) {
    const items: PlutusData[] = [];
    let o = arg.offset;
    if (arg.value === null) {
      for (;;) {
        need(buf, o, 1);
        if (buf[o] === 0xff) break;
        const item = decodeItem(buf, o, depth + 1);
        items.push(item.value);
        o = item.offset;
      }
      return { value: { kind: "array", value: items }, offset: o + 1 };
    }
    const count = readLength(buf, arg.offset, arg.value);
    for (let i = 0; i < count; i++) {
      const item = decodeItem(buf, o, depth + 1);
      items.push(item.value);
      o = item.offset;
    }
    return { value: { kind: "array", value: items }, offset: o };
  }

  if (major === 6) {
    if (arg.value === null) throw new CborError(`Malformed tag at offset ${start}`);
    const tag = arg.value;
    if (tag >= 121n && tag <= 127n) {
      const inner = decodeItem(buf, arg.offset, depth + 1);
      if (inner.value.kind !== "array") {
        throw new CborError(`Constructor tag ${tag} does not wrap an array of fields`);
      }
      return {
        value: { kind: "constr", index: Number(tag) - 121, fields: inner.value.value },
        offset: inner.offset,
      };
    }
    if (tag === 102n) {
      const inner = decodeItem(buf, arg.offset, depth + 1);
      const pair = inner.value.kind === "array" ? inner.value.value : [];
      const [index, fields] = pair;
      if (
        pair.length !== 2 ||
        index?.kind !== "int" ||
        fields?.kind !== "array" ||
        index.value > BigInt(Number.MAX_SAFE_INTEGER)
      ) {
        throw new CborError("Constructor tag 102 does not wrap [index, fields]");
      }
      return {
        value: { kind: "constr", index: Number(index.value), fields: fields.value },
        offset: inner.offset,
      };
    }
    throw new CborError(`Unsupported CBOR tag ${tag}`);
  }

  throw new CborError(`Unsupported CBOR major type ${major} at offset ${start}`);
}

export function decodePlutusData(hex: string): PlutusData {
  const buf = hexToBytes(hex);
  if (buf.length === 0) throw new CborError("Datum is empty");
  const { value, offset } = decodeItem(buf, 0, 0);
  if (offset !== buf.length) {
    throw new CborError(`Trailing bytes after decoding datum (${offset}/${buf.length})`);
  }
  return value;
}
