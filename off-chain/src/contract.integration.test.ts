import { existsSync } from "node:fs";

import { config as loadDotenv } from "dotenv";
import { MeshWallet, YaciProvider } from "@meshsdk/core";
import { describe, expect, it } from "vitest";

import { decodeRiftDatum, hasBundledBlueprint, RiftContract } from "./contract.js";
import { resolveNetwork } from "./node.js";

// End-to-end integration test against a real local devnet (Yaci DevKit):
// register an asset (mint its identity NFT, lock it Active), read its datum
// back from the chain, then request a financial operation while it is still
// Active (no quorum signatures needed for either step).
//
// NOT covered here: proposeAttestation / quorumConfirm / dispute /
// finalizeTransition. Each of those requires the spending transaction to
// carry a required-signer-hash for the quorum members whose signature
// `members_signed` checks via `extra_signatories` -- MeshJS's low-level
// `requiredSignerHash` is not exposed on the high-level `TxBuilder` this
// module uses (confirmed by inspecting its prototype chain). Wiring that in
// is follow-up work, not silently assumed to work. The on-chain validator
// itself DOES test every one of those paths directly (see
// on-chain/validators/rift.ak's test suite) -- what's missing here is only
// the off-chain transaction-building side.
//
// Gated so it runs ONLY when a devnet is available and the on-chain
// blueprint has been built:
//
//   • INDEXER_URL — written to ../.env by `just -f devnet/Justfile dev`, or
//     exported by the testing component's ephemeral `just test`.
//   • a bundled blueprint — produced by the on-chain `just build`.
//
// Otherwise it skips, so `just test` stays green with no devnet.

for (const path of ["../.env", ".env.local", ".env"]) {
  if (existsSync(path)) loadDotenv({ path, override: false });
}

const indexerUrl = (process.env.INDEXER_URL ?? "").trim();
const adminUrl = (process.env.YACI_ADMIN_URL ?? "http://localhost:10000").trim();
const canRun = indexerUrl !== "" && hasBundledBlueprint();

const requireDevnet = (process.env.CARDANO_INIT_REQUIRE_DEVNET ?? "").trim() !== "";

if (requireDevnet && indexerUrl !== "" && !hasBundledBlueprint()) {
  describe("RIFT asset lifecycle on a Yaci devnet", () => {
    it("must run under CARDANO_INIT_REQUIRE_DEVNET (devnet is live)", () => {
      throw new Error(
        "Devnet is live but no bundled blueprint — build the on-chain component first.",
      );
    });
  });
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function poll<T>(
  fn: () => Promise<T>,
  ok: (v: T) => boolean,
  tries = 60,
  ms = 1000,
): Promise<T> {
  let last!: T;
  for (let i = 0; i < tries; i++) {
    last = await fn();
    if (ok(last)) return last;
    await wait(ms);
  }
  throw new Error("timed out waiting for the devnet to reach the expected state");
}

async function confirmed(
  provider: YaciProvider,
  txHash: string,
  tries = 60,
  ms = 1000,
): Promise<void> {
  for (let i = 0; i < tries; i++) {
    try {
      const utxos = await provider.fetchUTxOs(txHash);
      if (utxos.length > 0) return;
    } catch {
      // not indexed yet — keep waiting
    }
    await wait(ms);
  }
  throw new Error(`tx ${txHash} was not confirmed on the devnet in time`);
}

(canRun ? describe : describe.skip)("RIFT asset lifecycle on a Yaci devnet", () => {
  it("registers an asset Active, then admits a financial operation while it stays Active", async () => {
    const provider = new YaciProvider(indexerUrl, adminUrl);

    const brewed = MeshWallet.brew();
    const words = Array.isArray(brewed) ? brewed : String(brewed).split(" ");
    const wallet = new MeshWallet({
      networkId: 0,
      fetcher: provider,
      submitter: provider,
      key: { type: "mnemonic", words },
    });
    await wallet.init();
    const address = await wallet.getChangeAddress();

    await provider.addressTopup(address, "10");
    await provider.addressTopup(address, "10000");
    await poll(
      () => provider.fetchAddressUTxOs(address),
      (utxos) => utxos.length >= 2,
    );

    const network = await resolveNetwork(
      {
        network: "preview",
        networkId: 0,
        provider: { kind: "yaci", url: indexerUrl, adminUrl },
        mnemonic: words,
      },
      provider,
    );
    const contract = new RiftContract({ provider, network, wallet });

    const utxos = await wallet.getUtxos();
    const seed = utxos[0];
    expect(seed, "the fresh wallet should have a seed UTxO to register with").toBeDefined();

    const params = {
      seedUtxo: { txHash: seed!.input.txHash, outputIndex: seed!.input.outputIndex },
      assetId: "RIFT-HOUSE-001",
      tokenName: "IntegrationHouse",
      quorum: { members: [], threshold: 1, challengeWindowMs: 3_600_000 },
    };

    const register = await contract.registerAsset(params);
    await register.sign();
    await register.submit();
    await confirmed(provider, register.txHash);

    const { address: scriptAddress, unit } = contract.getScripts(params);
    const assetUtxo = await contract.getAssetUtxo(scriptAddress, unit);
    expect(assetUtxo, "the register tx should produce an asset UTxO").toBeDefined();
    expect(decodeRiftDatum(assetUtxo!.output.plutusData!).state).toBe("Active");

    const financialOp = await contract.requestFinancialOperation(params, assetUtxo!);
    await financialOp.sign();
    await financialOp.submit();
    await confirmed(provider, financialOp.txHash);
    expect(financialOp.txHash).toMatch(/^[0-9a-f]{64}$/);
  }, 180_000);
});
