import { existsSync } from "node:fs";

import { config as loadDotenv } from "dotenv";
import { MeshWallet, resolvePaymentKeyHash, type UTxO, YaciProvider } from "@meshsdk/core";
import { describe, expect, it } from "vitest";

import { decodeRiftDatum, hasBundledBlueprint, RiftContract } from "./contract.js";
import { CreditGateContract, type CreditGateParams } from "./credit-gate.js";
import { resolveNetwork } from "./node.js";

// End-to-end integration test against a real local devnet (Yaci DevKit): the
// complete vertical flow this hackathon slice commits to (see docs/TOOLS.md),
// built and submitted for real, not just unit-tested at the Aiken level.
// register (mint, Active) -> admit a financial operation while Active ->
// propose an attestation -> quorum confirm (pins a short challenge window)
// -> wait for it to elapse -> finalize (-> Impaired) -> a financial
// operation is now rejected on-chain.
//
// One wallet plays funder, attester and sole quorum member (threshold 1):
// a single mnemonic can only ever co-sign as one key, so a true multi-party
// quorum (each member's own wallet signing in turn) is out of scope for this
// test -- the on-chain validator's own test suite (rift.ak) already covers
// every multi-signer threshold case directly, with fabricated signatories.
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

/**
 * Poll the asset UTxO until it comes from `producedByTxHash` specifically
 * AND (when `expectDatum` is given) its decoded datum satisfies it.
 * `confirmed()` only checks that a transaction's own hash is indexed;
 * `fetchAddressUTxOs` (which `getAssetUtxo` reads) is a separate,
 * independently-caught-up view in Yaci Store and can briefly still return
 * the UTxO a transaction just spent, or the right UTxO with its *datum*
 * attached a beat later -- confirmed live, three times: a stale datum from
 * the previous transaction; the stale UTxO itself reused in the next build
 * (Ogmios rejected it as an "extraneous redeemer"); and the right UTxO (by
 * tx hash) decoding fields that don't yet match what that same transaction
 * demonstrably wrote on-chain (the ledger accepted it, so the mismatch was
 * this read, not the chain). `expectDatum` guards against the third case the
 * same way the tx-hash check guards against the first two.
 */
async function pollAssetUtxo(
  contract: RiftContract,
  scriptAddress: string,
  unit: string,
  producedByTxHash: string,
  expectDatum?: (datum: ReturnType<typeof decodeRiftDatum>) => boolean,
  tries = 30,
  ms = 1000,
): Promise<{ utxo: UTxO; datum: ReturnType<typeof decodeRiftDatum> }> {
  for (let i = 0; i < tries; i++) {
    const utxo = await contract.getAssetUtxo(scriptAddress, unit);
    if (utxo?.input.txHash === producedByTxHash && utxo.output.plutusData !== undefined) {
      const datum = decodeRiftDatum(utxo.output.plutusData);
      if (expectDatum === undefined || expectDatum(datum)) return { utxo, datum };
    }
    await wait(ms);
  }
  throw new Error(
    `timed out waiting for the asset UTxO to come from tx ${producedByTxHash} with the expected datum`,
  );
}

async function findProducedOutput(
  provider: YaciProvider,
  address: string,
  txHash: string,
): Promise<UTxO> {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const output = (await provider.fetchAddressUTxOs(address)).find(
      (utxo) => utxo.input.txHash === txHash,
    );
    if (output) return output;
    await wait(1000);
  }
  throw new Error(`timed out waiting for ${txHash} at ${address}`);
}

(canRun ? describe : describe.skip)("RIFT asset lifecycle on a Yaci devnet", () => {
  it("runs the full vertical flow: Active -> financial op admitted -> propose -> confirm -> finalize -> Impaired -> financial op rejected", async () => {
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
    const walletKeyHash = resolvePaymentKeyHash(address);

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

    // A short challenge window (5s) so the test can wait it out on a 1s-block
    // devnet without running long; the single wallet is also the sole quorum
    // member (threshold 1) and, for this single-key demo, the sole
    // challenger too -- a real deployment keeps `challengers` disjoint from
    // `members` (spec/rift.md, F3), which a one-mnemonic devnet test can't
    // exercise.
    const params = {
      seedUtxo: { txHash: seed!.input.txHash, outputIndex: seed!.input.outputIndex },
      assetId: "RIFT-HOUSE-001",
      tokenName: "IntegrationHouse",
      quorum: {
        members: [walletKeyHash],
        threshold: 1,
        challengers: [walletKeyHash],
        challengeThreshold: 1,
        challengeWindowMs: 5_000,
      },
    };
    const { address: scriptAddress, unit } = contract.getScripts(params);
    const gateParams: CreditGateParams = {
      riftPolicyId: contract.getScripts(params).policyId,
      riftTokenName: params.tokenName,
      riftAssetId: params.assetId,
      beneficiaryKeyHash: walletKeyHash,
      beneficiaryAddress: address,
    };
    const gate = new CreditGateContract({ provider, network, wallet });
    const gateAddress = gate.getScripts(gateParams).address;
    const escrowValue = [{ unit: "lovelace", quantity: "3000000" }];

    console.log("[test] registering...");
    const register = await contract.registerAsset(params);
    await register.sign();
    await register.submit();
    await confirmed(provider, register.txHash);
    console.log("[test] register confirmed:", register.txHash);

    let { utxo: assetUtxo, datum } = await pollAssetUtxo(
      contract,
      scriptAddress,
      unit,
      register.txHash,
      (d) => d.state === "Active",
    );
    expect(datum.state).toBe("Active");

    console.log("[test] financial op (Active)...");
    const financialOp = await contract.requestFinancialOperation(params, assetUtxo);
    await financialOp.sign();
    await financialOp.submit();
    await confirmed(provider, financialOp.txHash);
    expect(financialOp.txHash).toMatch(/^[0-9a-f]{64}$/);
    console.log("[test] financial op confirmed:", financialOp.txHash);

    ({ utxo: assetUtxo } = await pollAssetUtxo(
      contract,
      scriptAddress,
      unit,
      financialOp.txHash,
      (d) => d.state === "Active",
    ));

    const activeDeposit = await gate.deposit(gateParams, escrowValue);
    await activeDeposit.sign();
    await activeDeposit.submit();
    await confirmed(provider, activeDeposit.txHash);
    const activeEscrow = await findProducedOutput(provider, gateAddress, activeDeposit.txHash);
    const activeRelease = await gate.release(gateParams, activeEscrow, assetUtxo);
    await activeRelease.sign();
    await activeRelease.submit();
    await confirmed(provider, activeRelease.txHash);
    await poll(
      () => provider.fetchAddressUTxOs(address),
      (outputs) => outputs.some((utxo) => utxo.input.txHash === activeRelease.txHash &&
        utxo.output.amount.length === 1 && utxo.output.amount[0].unit === "lovelace" &&
        utxo.output.amount[0].quantity === escrowValue[0].quantity),
    );
    await poll(
      () => provider.fetchAddressUTxOs(gateAddress),
      (utxos) => !utxos.some((utxo) => utxo.input.txHash === activeEscrow.input.txHash &&
        utxo.input.outputIndex === activeEscrow.input.outputIndex),
    );
    expect((await contract.getAssetUtxo(scriptAddress, unit))?.input).toEqual(assetUtxo.input);

    const reviewDeposit = await gate.deposit(gateParams, escrowValue);
    await reviewDeposit.sign();
    await reviewDeposit.submit();
    await confirmed(provider, reviewDeposit.txHash);
    const reviewEscrow = await findProducedOutput(provider, gateAddress, reviewDeposit.txHash);

    // Propose: the wallet, as the sole attester, claims Impaired.
    console.log("[test] propose attestation...");
    const propose = await contract.proposeAttestation(
      params,
      assetUtxo,
      "ipfs://devnet-evidence",
      "Impaired",
      walletKeyHash,
    );
    await propose.sign();
    await propose.submit();
    await confirmed(provider, propose.txHash);
    console.log("[test] propose confirmed:", propose.txHash);

    ({ utxo: assetUtxo, datum } = await pollAssetUtxo(
      contract,
      scriptAddress,
      unit,
      propose.txHash,
      (d) => d.state === "UnderReview" && !d.confirmed,
    ));
    expect(datum.state).toBe("UnderReview");
    expect(datum.confirmed).toBe(false);

    await expect(gate.release(gateParams, reviewEscrow, assetUtxo)).rejects.toThrow();

    // Confirm: the wallet, as the sole quorum member, confirms.
    const confirm = await contract.quorumConfirm(params, assetUtxo, [walletKeyHash]);
    await confirm.sign();
    await confirm.submit();
    await confirmed(provider, confirm.txHash);
    console.log("[test] quorum confirm confirmed:", confirm.txHash);

    const { utxo: confirmedUtxo, datum: confirmedDatum } = await pollAssetUtxo(
      contract,
      scriptAddress,
      unit,
      confirm.txHash,
      (d) => d.confirmed,
    );
    expect(confirmedDatum.confirmed).toBe(true);
    // Evaluate a timely quorum dispute with the builder's real validity bound.
    // Keep the confirmed UTxO for the finalization leg.
    await contract.dispute(params, confirmedUtxo, [walletKeyHash]);
    assetUtxo = confirmedUtxo;

    // Wait out the challenge window (devnet time, not wall-clock: poll the
    // tip until its own timestamp has passed the deadline).
    console.log("[test] waiting out the challenge window...");
    await poll(
      async () => {
        const block = await provider.get("blocks/latest");
        return Number(block?.time) * 1000;
      },
      (latestBlockTimeMs) => latestBlockTimeMs >= confirmedDatum.challengeDeadline,
      180,
      1000,
    );

    console.log("[test] finalize transition...");
    const finalize = await contract.finalizeTransition(params, assetUtxo);
    await finalize.sign();
    await finalize.submit();
    await confirmed(provider, finalize.txHash);
    console.log("[test] finalize confirmed:", finalize.txHash);

    ({ utxo: assetUtxo, datum } = await pollAssetUtxo(
      contract,
      scriptAddress,
      unit,
      finalize.txHash,
      (d) => d.state === "Impaired",
    ));
    expect(datum.state).toBe("Impaired");

    await expect(gate.release(gateParams, reviewEscrow, assetUtxo)).rejects.toThrow();

    // The financial operation is now rejected: the validator's
    // `old_datum.state == Active` check fails.
    await expect(
      contract.requestFinancialOperation(params, assetUtxo),
    ).rejects.toThrow();
  }, 360_000);
});
