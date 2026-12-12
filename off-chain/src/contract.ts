import {
  applyParamsToScript,
  BuiltinByteString,
  BuiltTx,
  Data,
  deserializeDatum,
  Integer,
  IFetcher,
  ISubmitter,
  List,
  mBool,
  mConStr,
  mConStr0,
  mConStr1,
  mConStr2,
  byteString,
  integer,
  list,
  outputReference,
  NetworkInput,
  guard,
  output,
  type PartEntry,
  validity,
  resolvePaymentKeyHash,
  resolveScriptHash,
  spend,
  mint,
  stringToHex,
  hexToString,
  TxBuilder,
  TxWallet,
  UTxO,
} from "@meshsdk/core";

import { bundledBlueprint } from "./blueprint.generated.js";

// Core, framework-agnostic bindings for the RIFT asset state machine. This
// module has no Node-only dependencies (no `fs`), so it is safe to import in a
// browser frontend as well as a backend. The on-chain blueprint is bundled in
// at build time from ../blueprint/plutus.json (see
// scripts/bundle-blueprint.mjs), so the contract always knows its validator —
// consumers never supply it.
//
// `rift_asset` is a single Aiken multivalidator: `mint` and `spend` compile to
// the SAME script (verified against the built blueprint — identical hash and
// compiledCode for every purpose), so one applied script serves as both the
// minting policy and the spending script address.

/** Plutus language version the on-chain validator is compiled to. */
export const LANGUAGE_VERSION = "V3" as const;

/**
 * Shape of the CIP-57 blueprint produced by the on-chain `aiken build`. Only
 * the fields this library reads are named; the index signatures tolerate the
 * many other fields a real plutus.json carries (preamble, redeemer, datum, …).
 */
export type Blueprint = {
  validators: { title: string; compiledCode: string; [key: string]: unknown }[];
  [key: string]: unknown;
};

/** The one compiled validator the RIFT flow needs (mint and spend share it). */
export type RiftValidators = {
  /** Compiled code of the `rift_asset` multivalidator. */
  riftAsset: string;
};

// Aiken prefixes validator titles with their module name, e.g.
// "rift.rift_asset.mint". We match on the "<validator>.<purpose>" suffix so
// the lookup is independent of the module (file) name.
export function findValidator(blueprint: Blueprint, suffix: string): string {
  const validator = blueprint.validators.find(
    (v) => v.title === suffix || v.title.endsWith(`.${suffix}`),
  );
  if (!validator) {
    const known = blueprint.validators.map((v) => v.title).join(", ");
    throw new Error(
      `Validator "${suffix}" not found in blueprint. Available: ${known}`,
    );
  }
  return validator.compiledCode;
}

/** Pull the `rift_asset` multivalidator out of a blueprint. */
export function getRiftValidators(blueprint: Blueprint): RiftValidators {
  // Any purpose works -- mint, spend and else all compile to the same script.
  return { riftAsset: findValidator(blueprint, "rift_asset.mint") };
}

/** The blueprint inlined at build time, or null if none was bundled. */
export { bundledBlueprint };

/** Whether a blueprint was bundled into this build. */
export function hasBundledBlueprint(): boolean {
  return bundledBlueprint !== null;
}

/**
 * The RIFT validator bundled at build time. Throws if none was bundled —
 * build the on-chain component and run the off-chain `just build`, or pass
 * `validators` to the contract explicitly.
 */
export function getBundledValidators(): RiftValidators {
  if (bundledBlueprint === null) {
    throw new Error(
      "No blueprint was bundled into this build. Build the on-chain component " +
        "(its `just build` writes ../blueprint/plutus.json), then run the " +
        "off-chain `just build`; or pass `validators` to RiftContract.",
    );
  }
  return getRiftValidators(bundledBlueprint);
}

/**
 * Where the contract reads the chain and sends transactions. Every Mesh
 * provider (BlockfrostProvider, YaciProvider, ...) is both.
 */
export type RiftProvider = IFetcher & ISubmitter;

/** A reference to the seed UTxO that parameterises an asset's registration. */
export type SeedUtxo = {
  txHash: string;
  outputIndex: number;
};

/** The three material states this hackathon slice models. See on-chain/validators/rift.ak. */
export type AssetState = "Active" | "UnderReview" | "Impaired";

/** The quorum parameters a `rift_asset` instance is deployed with. */
export type Quorum = {
  /** Hex-encoded verification-key hashes of the authorized attesters. */
  members: string[];
  /** Number of member signatures required to confirm, or to withdraw an unconfirmed proposal; proposals need one. */
  threshold: number;
  /**
   * Hex-encoded verification-key hashes of the independent challengers.
   * Disjoint from `members` by design: the quorum that confirms a claim is
   * deliberately not the same quorum authorized to dispute it (spec/rift.md,
   * F3). Only used once a claim is confirmed -- withdrawing an unconfirmed
   * proposal still goes through `members`/`threshold`.
   */
  challengers: string[];
  /** Number of challenger signatures required to dispute a confirmed claim. */
  challengeThreshold: number;
  /** Challenge window, in milliseconds, added to the confirm transaction's validity upper bound. */
  challengeWindowMs: number;
};

export type RiftAssetParams = {
  seedUtxo: SeedUtxo;
  /** Plain-text asset identifier, e.g. "RIFT-HOUSE-001". */
  assetId: string;
  /** Plain-text token name for the identity NFT. */
  tokenName: string;
  quorum: Quorum;
};

export type RiftScripts = {
  script: string;
  /** Equal to the script's hash: this multivalidator's policy id AND its spend-script hash. */
  policyId: string;
  address: string;
  /** The full asset unit (policy id + hex token name) of the identity NFT. */
  unit: string;
};

/**
 * The on-chain `RiftDatum` record, decoded to plain JS values. `evidenceHash`,
 * `requestedState` and `challengeDeadline` use a sentinel for "unset"
 * (`""`, `"Active"`, `0`) rather than `null`/`Option`: see the long comment
 * at the top of `on-chain/validators/rift.ak` for why `Option` is avoided
 * entirely in `RiftDatum` (a reproducible Aiken v1.1.24 `expect`-cast crash
 * on `None`, confirmed against a live devnet's Ogmios, not an evaluator
 * artifact). `Active` is never itself requested in this slice, so it is
 * never ambiguous with a real `requestedState`.
 */
export type RiftDatumValue = {
  assetId: string;
  state: AssetState;
  evidenceHash: string;
  requestedState: AssetState;
  confirmed: boolean;
  challengeDeadline: number;
};

const STATE_TAGS: Record<AssetState, number> = {
  Active: 0,
  UnderReview: 1,
  Impaired: 2,
};

const STATE_BY_TAG: AssetState[] = ["Active", "UnderReview", "Impaired"];

function encodeAssetState(state: AssetState) {
  const tag = STATE_TAGS[state];
  if (tag === 0) return mConStr0([]);
  if (tag === 1) return mConStr1([]);
  return mConStr2([]);
}

/** Build the inline-datum JSON for a `RiftDatum` record (Constr 0, 6 fields, in declaration order). */
export function encodeRiftDatum(datum: RiftDatumValue): Data {
  return mConStr(0, [
    stringToHex(datum.assetId),
    encodeAssetState(datum.state),
    datum.evidenceHash,
    encodeAssetState(datum.requestedState),
    mBool(datum.confirmed),
    datum.challengeDeadline,
  ]);
}

/** Decode a `RiftDatum` read back from an on-chain UTxO's inline datum. */
export function decodeRiftDatum(plutusData: string): RiftDatumValue {
  const decoded = deserializeDatum<List>(plutusData);
  const fields = (decoded as unknown as { fields: unknown[] }).fields;
  const [assetIdField, stateField, evidenceField, requestedField, confirmedField, deadlineField] =
    fields as [BuiltinByteString, { constructor: number }, BuiltinByteString, { constructor: number }, { constructor: number }, Integer];

  // Mesh's deserializer gives the constructor tag as a bigint (confirmed
  // live: `1n === 1` is `false` in JS -- strict equality never coerces
  // between bigint and number). `Number(...)` first makes every downstream
  // comparison safe; `stateOf`'s old array-indexing (`arr[tag]`) happened to
  // coerce a bigint key to its string form and so never showed this, but
  // `confirmed`'s direct `=== 1` always silently read as `false`.
  const tagOf = (f: unknown): number =>
    Number(
      (f as { constructor?: number }).constructor ??
        (f as { alternative?: number }).alternative,
    );
  const stateOf = (f: { constructor: number }): AssetState => STATE_BY_TAG[tagOf(f)]!;

  return {
    assetId: hexToString((assetIdField as BuiltinByteString).bytes),
    state: stateOf(stateField as { constructor: number }),
    evidenceHash: (evidenceField as BuiltinByteString).bytes,
    requestedState: stateOf(requestedField as { constructor: number }),
    confirmed: tagOf(confirmedField) === 1,
    challengeDeadline: Number((deadlineField as Integer).int),
  };
}

/** The five spend redeemers `rift_asset.spend` accepts. See on-chain/validators/rift.ak. */
export type RiftAction =
  | { tag: "ProposeAttestation"; evidenceHash: string; requestedState: AssetState }
  | { tag: "QuorumConfirm" }
  | { tag: "Dispute" }
  | { tag: "FinalizeTransition" }
  | { tag: "RequestFinancialOperation" };

function encodeRiftAction(action: RiftAction): Data {
  switch (action.tag) {
    case "ProposeAttestation":
      return mConStr(0, [action.evidenceHash, encodeAssetState(action.requestedState)]);
    case "QuorumConfirm":
      return mConStr(1, []);
    case "Dispute":
      return mConStr(2, []);
    case "FinalizeTransition":
      return mConStr(3, []);
    case "RequestFinancialOperation":
      return mConStr(4, []);
  }
}

export type RiftContractInput = {
  /**
   * Reads chain state (UTxOs, protocol parameters, cost models) and submits.
   * Give a MeshWallet the same provider object: its UTxO reads are cached for
   * 10 s, and a submit through this provider clears that cache.
   */
  provider: RiftProvider;
  /**
   * The network transactions are built for: "preview", "preprod", "mainnet",
   * or a devnet's `customNetwork(...)`. Every address is checked against it.
   */
  network: NetworkInput;
  /**
   * The wallet that pays, gets the change, and signs: a MeshWallet (backend)
   * or a CIP-30 wallet API (frontend).
   */
  wallet: TxWallet;
};

export class RiftContract {
  private readonly provider: RiftProvider;
  private readonly wallet: TxWallet;
  private readonly builder: TxBuilder;
  private readonly riftAssetCompiledCode: string;

  constructor(input: RiftContractInput) {
    this.provider = input.provider;
    this.wallet = input.wallet;
    // Prefer the provider's own remote evaluation (e.g. a Yaci devnet's node)
    // over Mesh's bundled local evaluator when the provider offers one: it is
    // the same evaluator the chain itself uses, rather than a third-party
    // reimplementation of the Plutus VM running off-chain.
    const evaluator =
      input.provider != null && "evaluateTx" in input.provider
        ? (input.provider as unknown as import("@meshsdk/core").IEvaluator)
        : undefined;
    this.builder = new TxBuilder({
      network: input.network,
      provider: input.provider,
      ...(evaluator ? { evaluator } : {}),
    });
    this.riftAssetCompiledCode = getBundledValidators().riftAsset;
  }

  /** Apply the eight validator parameters, in the blueprint's declared order. */
  private riftAssetCbor(params: RiftAssetParams): string {
    return applyParamsToScript(
      this.riftAssetCompiledCode,
      [
        outputReference(params.seedUtxo.txHash, params.seedUtxo.outputIndex),
        byteString(stringToHex(params.assetId)),
        byteString(stringToHex(params.tokenName)),
        list(params.quorum.members.map((m) => byteString(m))),
        integer(params.quorum.threshold),
        list(params.quorum.challengers.map((c) => byteString(c))),
        integer(params.quorum.challengeThreshold),
        integer(params.quorum.challengeWindowMs),
      ],
      "JSON",
    );
  }

  /**
   * Derive the parameterised script, policy id, and script address for one
   * asset instance. Pure: no wallet or network access, so it is safe to call
   * from a frontend to preview an address.
   */
  getScripts(params: RiftAssetParams): RiftScripts {
    const script = this.riftAssetCbor(params);
    const policyId = resolveScriptHash(script, LANGUAGE_VERSION);
    const tokenNameHex = stringToHex(params.tokenName);
    return {
      script,
      policyId,
      address: this.builder.scriptAddress({ code: script, version: LANGUAGE_VERSION }),
      unit: policyId + tokenNameHex,
    };
  }

  /**
   * Register a new asset: mints its identity NFT and locks it at the
   * script address in `Active` state. Returns the built, UNSIGNED
   * transaction: `await built.sign()` then `await built.submit()`.
   */
  registerAsset = async (params: RiftAssetParams): Promise<BuiltTx> => {
    const { script, address, unit } = this.getScripts(params);
    const { utxos } = await this.builder.readPayer(this.wallet);
    const seed = utxos.find(
      (u) =>
        u.txHash === params.seedUtxo.txHash &&
        u.outputIndex === params.seedUtxo.outputIndex,
    );
    if (seed === undefined) {
      throw new Error("The seed UTxO is not in the payer wallet's UTxO set.");
    }
    const datum = encodeRiftDatum({
      assetId: params.assetId,
      state: "Active",
      evidenceHash: "",
      requestedState: "Active",
      confirmed: false,
      challengeDeadline: 0,
    });

    return this.builder.build(
      [
        spend.pubKey({ utxo: seed, label: "seed" }),
        mint.plutus({
          script: { code: script, version: LANGUAGE_VERSION },
          redeemer: { data: mConStr0([]) },
          assets: { [stringToHex(params.tokenName)]: 1n },
        }),
        output({
          address,
          value: { lovelace: 2_000_000n, [unit]: 1n },
          datum: { type: "inline", data: datum },
          label: "riftAsset",
        }),
      ],
      { payer: this.wallet },
    );
  };

  /**
   * Spend the asset UTxO with `action`, replacing its datum with
   * `nextDatum`. Shared by every state-transition method below: each one is
   * "the same UTxO, the same value, a new datum, a specific redeemer".
   *
   * `requiredSigners` declares each hex verification-key hash that must
   * co-sign THIS transaction (Conway's `required_signers` field -- the
   * validator's `members_signed` reads it via `extra_signatories`) via
   * `guard.pubKey`. It is the caller's job to make sure a wallet actually
   * holding each of those keys signs afterward (`built.sign()` covers the
   * payer's own key; a true multi-party quorum needs each member's wallet to
   * sign the same built transaction in turn -- out of scope for this
   * single-connected-wallet demo frontend, see docs/TOOLS.md).
   */
  private transition = async (
    params: RiftAssetParams,
    assetUtxo: UTxO,
    action: RiftAction,
    nextDatum: RiftDatumValue,
    requiredSigners: string[] = [],
    validityRange: { from?: number; until?: number } = {},
  ): Promise<BuiltTx> => {
    const { script, address } = this.getScripts(params);
    const steps: PartEntry[] = [
      spend.plutus({
        utxo: assetUtxo,
        script: { code: script, version: LANGUAGE_VERSION },
        redeemer: { data: encodeRiftAction(action) },
        label: "riftAsset",
      }),
      output({
        address,
        value: assetUtxo.output.amount,
        datum: { type: "inline", data: encodeRiftDatum(nextDatum) },
        label: "riftAsset",
      }),
      ...requiredSigners.map((keyHash) => guard.pubKey({ keyHash })),
    ];
    if (validityRange.from !== undefined || validityRange.until !== undefined) {
      steps.push(validity(validityRange));
    }
    return this.builder.build(steps, { payer: this.wallet });
  };

  /**
   * Round down to the nearest second, in POSIX milliseconds. Mesh converts a
   * validity bound to a slot when building (this devnet's slots are 1s), so
   * picking a value already on a slot boundary means the on-chain
   * `Finite(now)` the validator reads back matches exactly what this module
   * computed here -- no off-by-rounding mismatch with the datum it expects.
   */
  private static floorToSecond(ms: number): number {
    return Math.floor(ms / 1000) * 1000;
  }

  /** Round up to the nearest second, in POSIX milliseconds. See `floorToSecond`. */
  private static ceilToSecond(ms: number): number {
    return Math.ceil(ms / 1000) * 1000;
  }

  /** A single attester claims `requestedState`, with the hash of the evidence they rely on. */
  proposeAttestation = async (
    params: RiftAssetParams,
    assetUtxo: UTxO,
    evidenceHash: string,
    requestedState: AssetState,
    attesterKeyHash: string,
  ): Promise<BuiltTx> => {
    const current = this.readDatum(assetUtxo);
    return this.transition(
      params,
      assetUtxo,
      { tag: "ProposeAttestation", evidenceHash, requestedState },
      {
        ...current,
        state: "UnderReview",
        evidenceHash,
        requestedState,
        confirmed: false,
        challengeDeadline: 0,
      },
      [attesterKeyHash],
    );
  };

  /**
   * How far into the future `quorumConfirm`'s validity upper bound is set,
   * past "now" as this method computes it. The ledger only accepts a
   * transaction while the current slot is still within its validity
   * interval, so a bound set to exactly "now" is already in the past by the
   * time building, signing and submission finish -- confirmed live against a
   * devnet: a bound of plain `now` was refused at submission
   * ("OutsideValidityIntervalUTxO"-class rejection; the ledger just reports
   * "refused the transaction", with the specific reason in the node's own
   * log). This buffer is slack for that latency, not a security boundary.
   */
  private static readonly VALIDITY_SUBMIT_BUFFER_MS = 120_000;

  /**
   * The quorum confirms the pending claim. The validator pins
   * `challenge_deadline` to this transaction's own validity upper bound plus
   * the baked `challenge_window` -- this method sets that upper bound itself
   * (`now` plus `VALIDITY_SUBMIT_BUFFER_MS`, floored to a slot boundary) so
   * the continuation datum it builds names the exact value the validator
   * will compute, not a guess.
   */
  quorumConfirm = async (
    params: RiftAssetParams,
    assetUtxo: UTxO,
    signerKeyHashes: string[],
  ): Promise<BuiltTx> => {
    const current = this.readDatum(assetUtxo);
    const until = RiftContract.floorToSecond(
      Date.now() + RiftContract.VALIDITY_SUBMIT_BUFFER_MS,
    );
    const challengeDeadline = until + params.quorum.challengeWindowMs;
    return this.transition(
      params,
      assetUtxo,
      { tag: "QuorumConfirm" },
      { ...current, confirmed: true, challengeDeadline },
      signerKeyHashes,
      { until },
    );
  };

  /**
   * The quorum reverts a claim that is not yet final: withdraws an unconfirmed
   * proposal, or reverts a confirmed one before its challenge deadline.
   */
  dispute = async (
    params: RiftAssetParams,
    assetUtxo: UTxO,
    signerKeyHashes: string[],
  ): Promise<BuiltTx> => {
    const current = this.readDatum(assetUtxo);
    return this.transition(
      params,
      assetUtxo,
      { tag: "Dispute" },
      {
        ...current,
        state: "Active",
        evidenceHash: "",
        requestedState: "Active",
        confirmed: false,
        challengeDeadline: 0,
      },
      signerKeyHashes,
      current.confirmed ? { until: RiftContract.floorToSecond(current.challengeDeadline) } : {},
    );
  };

  /**
   * Permissionless once the challenge window has elapsed: the claimed
   * transition becomes final. The validator requires this transaction's own
   * validity lower bound to be `>= challenge_deadline`; this method sets it
   * (ceiled to a slot boundary, so it never rounds to just *before* the
   * deadline).
   */
  finalizeTransition = async (params: RiftAssetParams, assetUtxo: UTxO): Promise<BuiltTx> => {
    const current = this.readDatum(assetUtxo);
    if (current.requestedState === "Active") {
      throw new Error("No requested_state on this UTxO's datum -- nothing to finalize.");
    }
    return this.transition(
      params,
      assetUtxo,
      { tag: "FinalizeTransition" },
      {
        ...current,
        state: current.requestedState,
        evidenceHash: "",
        requestedState: "Active",
        confirmed: false,
        challengeDeadline: 0,
      },
      [],
      { from: RiftContract.ceilToSecond(current.challengeDeadline) },
    );
  };

  /**
   * Model a financial operation gated on the asset's current state. Admitted
   * only when `state == Active`; the UTxO is otherwise left unchanged. No
   * lending/collateral contract exists in this slice (see docs/TOOLS.md) --
   * this only proves the precondition.
   */
  requestFinancialOperation = async (
    params: RiftAssetParams,
    assetUtxo: UTxO,
  ): Promise<BuiltTx> => {
    const current = this.readDatum(assetUtxo);
    return this.transition(params, assetUtxo, { tag: "RequestFinancialOperation" }, current);
  };

  /**
   * The connected wallet's own payment-key hash, in hex -- the natural
   * "required signer" when this same wallet is acting as an attester or
   * quorum member. A true multi-party quorum needs each member's own
   * wallet to supply its own hash the same way.
   */
  getWalletKeyHash = async (): Promise<string> => {
    const address = await this.wallet.getChangeAddress();
    return resolvePaymentKeyHash(address);
  };

  /** Decode the `RiftDatum` carried by an asset UTxO's inline datum. */
  readDatum = (assetUtxo: UTxO): RiftDatumValue => {
    if (assetUtxo.output.plutusData === undefined) {
      throw new Error("The asset UTxO has no inline datum.");
    }
    return decodeRiftDatum(assetUtxo.output.plutusData);
  };

  /** Find the asset UTxO at `address` (the one carrying `unit`). */
  getAssetUtxo = async (address: string, unit: string): Promise<UTxO | undefined> => {
    const utxos = await this.provider.fetchAddressUTxOs(address);
    return utxos.find((u) => u.output.amount.some((a) => a.unit === unit));
  };
}
