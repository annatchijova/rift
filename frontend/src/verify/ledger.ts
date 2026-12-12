// Reads an asset's state from a Blockfrost-compatible REST endpoint and turns
// it into a three-state verdict. No wallet, no Mesh, no RIFT library.
//
// What the verdict can and cannot claim: it reports what the endpoint the
// user supplied says about the ledger. It does not validate the chain itself,
// so it is exactly as trustworthy as that endpoint.

import { decodeRiftDatum, type RiftDatum } from "./rift-datum";

export type Verdict = "verified" | "warning" | "failed";

export interface VerifyInput {
  provider: string;
  address: string;
  unit: string;
  txHashes: string[];
}

export type InputErrors = Partial<Record<"provider" | "address" | "unit" | "txHashes", string>>;

export interface Endpoint {
  baseUrl: string;
  headers: Record<string, string>;
  // Safe to display: never contains the project id or a URL that carries auth.
  label: string;
}

export interface UtxoReport {
  txHash: string;
  outputIndex: number;
  quantity: string;
  datumHex: string | null;
  datum: RiftDatum | null;
  error: string | null;
}

export interface TxReport {
  hash: string;
  blockHeight: number | null;
  slot: number | null;
  validContract: boolean | null;
  fees: string | null;
  error: string | null;
}

export interface VerifyReport {
  verdict: Verdict;
  summary: string;
  reasons: string[];
  endpointLabel: string;
  utxosScanned: number;
  listingComplete: boolean;
  utxos: UtxoReport[];
  txs: TxReport[];
}

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

const BLOCKFROST_PREPROD = "https://cardano-preprod.blockfrost.io/api/v0";
const PAGE_SIZE = 100;
export const MAX_PAGES = 10;
export const MAX_TX_HASHES = 20;

const isUrl = (provider: string): boolean => /^https?:\/\//i.test(provider);

function isParsableUrl(value: string): boolean {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

export function parseTxHashes(raw: string): string[] {
  return [...new Set(raw.split(/[\s,]+/).map((h) => h.trim().toLowerCase()).filter(Boolean))];
}

export function validateInput(input: VerifyInput): InputErrors {
  const errors: InputErrors = {};
  const provider = input.provider.trim();
  if (!provider) {
    errors.provider = "Enter a Blockfrost preprod project id or a Blockfrost-compatible base URL.";
  } else if (isUrl(provider)) {
    if (!isParsableUrl(provider)) errors.provider = "This URL is not valid.";
  } else if (!/^[A-Za-z0-9]+$/.test(provider)) {
    errors.provider = "A project id contains only letters and digits. For a URL, start with https://.";
  }
  if (!/^addr_test1[02-9ac-hj-np-z]+$/.test(input.address.trim())) {
    errors.address = "Enter a testnet address (it starts with addr_test1).";
  }
  const unit = input.unit.trim();
  if (!/^[0-9a-fA-F]{56,120}$/.test(unit) || unit.length % 2 !== 0) {
    errors.unit = "Enter the asset unit in hex: the 56-character policy id followed by the asset name.";
  }
  if (input.txHashes.some((h) => !/^[0-9a-f]{64}$/.test(h))) {
    errors.txHashes = "Each transaction hash is 64 hex characters.";
  } else if (input.txHashes.length > MAX_TX_HASHES) {
    errors.txHashes = `Enter at most ${MAX_TX_HASHES} transaction hashes.`;
  }
  return errors;
}

export function resolveEndpoint(providerRaw: string): Endpoint {
  const provider = providerRaw.trim();
  // A full Demeter (or other Blockfrost-compatible) URL carries its own auth
  // in the host or path, so no header is sent. A bare project id goes only to
  // Blockfrost's preprod host, in the project_id header.
  if (isUrl(provider)) {
    return { baseUrl: provider.replace(/\/+$/, ""), headers: {}, label: "Custom endpoint (the URL you entered)" };
  }
  return {
    baseUrl: BLOCKFROST_PREPROD,
    headers: { project_id: provider },
    label: "Blockfrost preprod (cardano-preprod.blockfrost.io)",
  };
}

async function getJson(endpoint: Endpoint, path: string, fetchFn: FetchLike): Promise<unknown> {
  let res: Response;
  try {
    res = await fetchFn(`${endpoint.baseUrl}${path}`, {
      method: "GET",
      headers: endpoint.headers,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch (e) {
    throw new Error(`GET ${path} did not complete: ${e instanceof Error ? e.message : String(e)}`);
  }
  if (!res.ok) {
    const body = (await res.text().catch(() => "")).slice(0, 200);
    throw new Error(`GET ${path} answered HTTP ${res.status}${body ? `: ${body}` : ""}`);
  }
  try {
    return await res.json();
  } catch {
    throw new Error(`GET ${path} did not answer with JSON`);
  }
}

interface RawUtxo {
  tx_hash: string;
  output_index: number;
  amount: { unit: string; quantity: string }[];
  inline_datum: string | null;
}

function asRawUtxo(value: unknown): RawUtxo {
  const u = value as Partial<RawUtxo> | null;
  const amountOk =
    Array.isArray(u?.amount) &&
    u.amount.every((a) => typeof a?.unit === "string" && typeof a?.quantity === "string");
  if (!u || typeof u.tx_hash !== "string" || typeof u.output_index !== "number" || !amountOk) {
    throw new Error("The endpoint answered with an unexpected UTxO shape");
  }
  return {
    tx_hash: u.tx_hash,
    output_index: u.output_index,
    amount: u.amount as RawUtxo["amount"],
    inline_datum: typeof u.inline_datum === "string" ? u.inline_datum : null,
  };
}

async function listUtxos(
  endpoint: Endpoint,
  address: string,
  fetchFn: FetchLike,
): Promise<{ utxos: RawUtxo[]; complete: boolean }> {
  // Keyed by output reference, so an endpoint that ignores `page` and repeats
  // itself cannot make one UTxO look like several.
  const seen = new Map<string, RawUtxo>();
  for (let page = 1; page <= MAX_PAGES; page++) {
    const body = await getJson(endpoint, `/addresses/${encodeURIComponent(address)}/utxos?page=${page}`, fetchFn);
    if (!Array.isArray(body)) throw new Error("The endpoint answered with an unexpected UTxO shape");
    for (const utxo of body.map(asRawUtxo)) seen.set(`${utxo.tx_hash}#${utxo.output_index}`, utxo);
    if (body.length < PAGE_SIZE) return { utxos: [...seen.values()], complete: true };
  }
  return { utxos: [...seen.values()], complete: false };
}

function reportUtxo(raw: RawUtxo, unit: string): UtxoReport {
  const base = {
    txHash: raw.tx_hash,
    outputIndex: raw.output_index,
    quantity: raw.amount.find((a) => a.unit === unit)?.quantity ?? "0",
    datumHex: raw.inline_datum,
  };
  if (!raw.inline_datum) {
    return { ...base, datum: null, error: "No inline datum present, so the state cannot be decoded." };
  }
  try {
    return { ...base, datum: decodeRiftDatum(raw.inline_datum), error: null };
  } catch (e) {
    return { ...base, datum: null, error: e instanceof Error ? e.message : String(e) };
  }
}

async function reportTx(endpoint: Endpoint, hash: string, fetchFn: FetchLike): Promise<TxReport> {
  const empty = { hash, blockHeight: null, slot: null, validContract: null, fees: null };
  try {
    const tx = (await getJson(endpoint, `/txs/${encodeURIComponent(hash)}`, fetchFn)) as Record<
      string,
      unknown
    > | null;
    return {
      hash,
      blockHeight: typeof tx?.block_height === "number" ? tx.block_height : null,
      slot: typeof tx?.slot === "number" ? tx.slot : null,
      validContract: typeof tx?.valid_contract === "boolean" ? tx.valid_contract : null,
      fees: typeof tx?.fees === "string" ? tx.fees : null,
      error: null,
    };
  } catch (e) {
    return { ...empty, error: e instanceof Error ? e.message : String(e) };
  }
}

const INCOMPLETE =
  `The endpoint kept answering with full pages and only the first ${MAX_PAGES} pages ` +
  "were read, so the UTxO listing is incomplete.";

export async function verifyAsset(input: VerifyInput, fetchFn: FetchLike): Promise<VerifyReport> {
  const endpoint = resolveEndpoint(input.provider);
  const address = input.address.trim();
  const unit = input.unit.trim().toLowerCase();
  const report: VerifyReport = {
    verdict: "failed",
    summary: "",
    reasons: [],
    endpointLabel: endpoint.label,
    utxosScanned: 0,
    listingComplete: false,
    utxos: [],
    txs: [],
  };

  // Transaction lookups run alongside the state read and never decide it: a
  // failed lookup must not discard a state that was read and decoded.
  const txsPending = Promise.all(input.txHashes.map((hash) => reportTx(endpoint, hash, fetchFn)));

  let listing: { utxos: RawUtxo[]; complete: boolean };
  try {
    listing = await listUtxos(endpoint, address, fetchFn);
  } catch (e) {
    report.txs = await txsPending;
    report.summary = "The ledger could not be read.";
    report.reasons.push(e instanceof Error ? e.message : String(e));
    return report;
  }
  report.txs = await txsPending;
  report.utxosScanned = listing.utxos.length;
  report.listingComplete = listing.complete;
  report.utxos = listing.utxos
    .filter((u) => u.amount.some((a) => a.unit === unit))
    .map((u) => reportUtxo(u, unit));

  const decoded = report.utxos.filter((u) => u.datum !== null);

  if (report.utxos.length === 0) {
    report.summary = "No live UTxO at this address holds this asset unit.";
    report.reasons.push("Either it was never registered here, or the asset moved or was consumed.");
    if (!listing.complete) report.reasons.push(INCOMPLETE);
    return report;
  }
  if (decoded.length === 0) {
    report.summary = "The asset UTxO was found, but its state could not be decoded.";
    for (const u of report.utxos) report.reasons.push(`${u.txHash}#${u.outputIndex}: ${u.error}`);
    return report;
  }

  if (report.utxos.length > 1) {
    report.reasons.push(
      `${report.utxos.length} live UTxOs hold this unit at this address. ` +
        "That should not happen for a correctly functioning state NFT.",
    );
    for (const u of report.utxos) {
      if (u.error) report.reasons.push(`${u.txHash}#${u.outputIndex}: ${u.error}`);
    }
  }
  for (const u of decoded) {
    if (u.quantity !== "1") {
      report.reasons.push(`${u.txHash}#${u.outputIndex} holds quantity ${u.quantity} of the unit; a state NFT has exactly 1.`);
    }
  }
  if (!listing.complete) {
    report.reasons.push(`${INCOMPLETE} A second UTxO holding the unit cannot be ruled out.`);
  }
  for (const tx of report.txs) {
    if (tx.error) report.reasons.push(`Transaction ${tx.hash} could not be looked up: ${tx.error}`);
    else if (tx.validContract === false) {
      report.reasons.push(`Transaction ${tx.hash} is on-chain with valid_contract=false (its scripts failed).`);
    }
  }

  if (report.reasons.length > 0) {
    report.verdict = "warning";
    report.summary = "A state was read and decoded, but not everything checked out.";
  } else {
    report.verdict = "verified";
    report.summary =
      "Exactly one live UTxO at this address holds the unit, and its inline datum decodes as a RiftDatum.";
  }
  return report;
}
