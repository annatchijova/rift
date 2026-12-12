import { BlockfrostProvider, type UTxO } from "@meshsdk/core";
import { describe, expect, it, vi } from "vitest";

import {
  encodeRiftDatum,
  getBundledValidators,
  hasBundledBlueprint,
  RiftAssetParams,
  RiftContract,
} from "./contract.js";

// The blueprint is bundled before tests run (the npm "pretest" hook calls
// scripts/bundle-blueprint.mjs), so these run only once the on-chain component
// has been built. They need no wallet or network — script parameterisation,
// address derivation, and datum encoding are pure.
const bundled = hasBundledBlueprint();

const SEED_UTXO = {
  txHash: "0000000000000000000000000000000000000000000000000000000000000000",
  outputIndex: 0,
};

const MEMBER_A = "00000000000000000000000000000000000000000000000001";
const MEMBER_B = "00000000000000000000000000000000000000000000000002";
const CHALLENGER_X = "00000000000000000000000000000000000000000000000004";
const CHALLENGER_Y = "00000000000000000000000000000000000000000000000005";

const TEST_PARAMS: RiftAssetParams = {
  seedUtxo: SEED_UTXO,
  assetId: "RIFT-HOUSE-001",
  tokenName: "rift-house-001",
  quorum: {
    members: [MEMBER_A, MEMBER_B],
    threshold: 2,
    challengers: [CHALLENGER_X, CHALLENGER_Y],
    challengeThreshold: 2,
    challengeWindowMs: 3_600_000,
  },
};

describe("RIFT off-chain", () => {
  it.runIf(bundled)("bundles the rift_asset multivalidator from the blueprint", () => {
    const { riftAsset } = getBundledValidators();
    expect(riftAsset.length).toBeGreaterThan(0);
  });

  it.runIf(bundled)(
    "derives a policy id and script address from the bundled blueprint",
    () => {
      const contract = new RiftContract({
        // Pure derivation does not touch these; cast for the offline test.
        provider: undefined as never,
        wallet: undefined as never,
        network: "preview",
      });

      const scripts = contract.getScripts(TEST_PARAMS);

      // Policy id is a 28-byte blake2b-224 hash → 56 hex chars.
      expect(scripts.policyId).toMatch(/^[0-9a-f]{56}$/);
      // Preview/preprod script addresses are bech32 with the `addr_test` HRP.
      expect(scripts.address.startsWith("addr_test")).toBe(true);
      expect(scripts.unit.startsWith(scripts.policyId)).toBe(true);
    },
  );

  it.runIf(bundled)("looks up assets by the full unit across policies", async () => {
    const provider = new BlockfrostProvider("https://blockfrost.invalid");
    const fetchAddressUTxOs = vi.spyOn(provider, "fetchAddressUTxOs").mockResolvedValue([]);
    const contract = new RiftContract({
      provider,
      wallet: undefined as never,
      network: "preview",
    });
    const earlier = contract.getScripts(TEST_PARAMS);
    const later = contract.getScripts({
      ...TEST_PARAMS,
      seedUtxo: { ...SEED_UTXO, outputIndex: 1 },
    });

    expect(later.policyId).not.toBe(earlier.policyId);
    expect(later.address).not.toBe(earlier.address);
    expect(later.unit).not.toBe(earlier.unit);
    expect(later.unit.slice(later.policyId.length)).toBe(
      earlier.unit.slice(earlier.policyId.length),
    );

    const earlierUtxo: UTxO = {
      input: { txHash: "11".repeat(32), outputIndex: 0 },
      output: { address: earlier.address, amount: [{ unit: earlier.unit, quantity: "1" }] },
    };
    const laterUtxo: UTxO = {
      input: { txHash: "22".repeat(32), outputIndex: 0 },
      output: { address: later.address, amount: [{ unit: later.unit, quantity: "1" }] },
    };

    fetchAddressUTxOs.mockResolvedValueOnce([earlierUtxo, laterUtxo]);
    expect(await contract.getAssetUtxo(later.address, later.unit)).toBe(laterUtxo);
    expect(fetchAddressUTxOs).toHaveBeenNthCalledWith(1, later.address);

    fetchAddressUTxOs.mockResolvedValueOnce([earlierUtxo]);
    expect(await contract.getAssetUtxo(later.address, later.unit)).toBeUndefined();
  });

  // These check encodeRiftDatum's output structure directly: field order
  // matches RiftDatum's declaration in on-chain/validators/rift.ak, and
  // constructor tags match Aiken's standard encodings (nullary enum variants
  // in declaration order; Bool False=0/True=1). RiftDatum deliberately has no
  // Option fields -- see the long comment at the top of rift.ak: Aiken
  // v1.1.24 reproducibly crashes `expect`-casting a `None` through this
  // project's exact multi-purpose-validator-plus-library-import combination,
  // confirmed against a live devnet's Ogmios, not an evaluator artifact.
  // `evidenceHash`/`challengeDeadline` use a sentinel ("" / 0) instead, and
  // `requestedState` uses `Active` (never itself a valid request in this
  // slice) as its "unset" sentinel.
  // A full encode -> real CBOR -> decodeRiftDatum round trip needs a built
  // transaction and is covered by the devnet integration test (see
  // contract.integration.test.ts), which this fix was verified against live.
  it("encodes a pending-claim RiftDatum with the expected field order and tags", () => {
    const encoded = encodeRiftDatum({
      assetId: "RIFT-HOUSE-001",
      state: "UnderReview",
      evidenceHash: "deadbeef",
      requestedState: "Impaired",
      confirmed: true,
      challengeDeadline: 1_700_000_000_000,
    }) as { alternative: number; fields: unknown[] };

    expect(encoded.alternative).toBe(0);
    const [assetIdF, stateF, evidenceF, requestedF, confirmedF, deadlineF] =
      encoded.fields as unknown[];
    expect((stateF as { alternative: number }).alternative).toBe(1); // UnderReview
    expect(evidenceF).toBe("deadbeef");
    expect((requestedF as { alternative: number }).alternative).toBe(2); // Impaired
    expect((confirmedF as { alternative: number }).alternative).toBe(1); // True
    expect(deadlineF).toBe(1_700_000_000_000);
    expect(assetIdF).toBeDefined();
  });

  it("encodes a resting RiftDatum with every sentinel field unset", () => {
    const encoded = encodeRiftDatum({
      assetId: "RIFT-HOUSE-001",
      state: "Active",
      evidenceHash: "",
      requestedState: "Active",
      confirmed: false,
      challengeDeadline: 0,
    }) as { alternative: number; fields: unknown[] };

    const [, stateF, evidenceF, requestedF, confirmedF, deadlineF] = encoded.fields as unknown[];
    expect((stateF as { alternative: number }).alternative).toBe(0); // Active
    expect(evidenceF).toBe(""); // unset
    expect((requestedF as { alternative: number }).alternative).toBe(0); // Active sentinel
    expect((confirmedF as { alternative: number }).alternative).toBe(0); // False
    expect(deadlineF).toBe(0); // unset
  });
});
