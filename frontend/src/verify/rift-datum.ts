// Decodes an inline datum against the fixed RiftDatum shape documented in
// on-chain/validators/rift.ak and spec/rift.md section 3. Stricter than
// scripts/verify-preprod.mjs: every field's kind is checked, and an unknown
// state constructor is an error instead of being printed as "unknown".

import { bytesToHex, decodePlutusData, type PlutusData } from "./cbor";

export type AssetState = "Active" | "UnderReview" | "Impaired";

const ASSET_STATE_BY_INDEX: readonly AssetState[] = ["Active", "UnderReview", "Impaired"];

export interface ByteField {
  hex: string;
  // Present only when the bytes are printable UTF-8; otherwise read `hex`.
  text: string | null;
}

export interface RiftDatum {
  assetId: ByteField;
  state: AssetState;
  evidenceHash: ByteField;
  requestedState: AssetState;
  confirmed: boolean;
  // POSIX milliseconds; 0 means unset.
  challengeDeadline: bigint;
}

export class DatumShapeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatumShapeError";
  }
}

function byteField(data: PlutusData, name: string): ByteField {
  if (data.kind !== "bytes") throw new DatumShapeError(`${name} is not a byte string`);
  let text: string | null = null;
  try {
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(data.value);
    // Control characters would make the "text" reading misleading; show hex only.
    if (!/[\u0000-\u001f\u007f-\u009f]/.test(decoded)) text = decoded;
  } catch {
    text = null;
  }
  return { hex: bytesToHex(data.value), text };
}

function assetState(data: PlutusData, name: string): AssetState {
  if (data.kind !== "constr" || data.fields.length !== 0) {
    throw new DatumShapeError(`${name} is not an AssetState constructor`);
  }
  const state = ASSET_STATE_BY_INDEX[data.index];
  if (state === undefined) {
    throw new DatumShapeError(`${name} uses unknown AssetState constructor ${data.index}`);
  }
  return state;
}

function bool(data: PlutusData, name: string): boolean {
  if (data.kind !== "constr" || data.fields.length !== 0 || data.index > 1) {
    throw new DatumShapeError(`${name} is not a Bool`);
  }
  return data.index === 1;
}

export function decodeRiftDatum(hex: string): RiftDatum {
  const data = decodePlutusData(hex);
  if (data.kind !== "constr" || data.index !== 0 || data.fields.length !== 6) {
    throw new DatumShapeError("Datum does not match the RiftDatum shape (constructor 0, 6 fields)");
  }
  const [assetId, state, evidenceHash, requestedState, confirmed, deadline] = data.fields;
  if (deadline.kind !== "int") {
    throw new DatumShapeError("challenge_deadline is not an integer");
  }
  return {
    assetId: byteField(assetId, "asset_id"),
    state: assetState(state, "state"),
    evidenceHash: byteField(evidenceHash, "evidence_hash"),
    requestedState: assetState(requestedState, "requested_state"),
    confirmed: bool(confirmed, "confirmed"),
    challengeDeadline: deadline.value,
  };
}
