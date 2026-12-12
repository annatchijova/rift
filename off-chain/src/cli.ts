import type { UTxO } from "@meshsdk/core";

import {
  getBundledValidators,
  hasBundledBlueprint,
  RiftAssetParams,
  RiftContract,
} from "./contract.js";
import { createRiftContractFromEnv, loadEnv, topupOnDevnet } from "./node.js";

// Runnable entry point for `just dev` / `npm start` and the state-transition
// commands. It submits real transactions when the blueprint is bundled and the
// required environment variables are present, and degrades to guidance
// otherwise. The blueprint is bundled from ../blueprint/plutus.json before this
// runs (the npm "pre" hooks call scripts/bundle-blueprint.mjs).
//
//   npm start                                 # status: blueprint + env readiness
//   npx tsx src/cli.ts register <assetId> <tokenName> <seedTxHash> <seedIndex>
//   npx tsx src/cli.ts propose <assetId> <tokenName> <seedTxHash> <seedIndex> <evidenceHash>
//   npx tsx src/cli.ts confirm  <assetId> <tokenName> <seedTxHash> <seedIndex>
//   npx tsx src/cli.ts dispute  <assetId> <tokenName> <seedTxHash> <seedIndex>
//   npx tsx src/cli.ts finalize <assetId> <tokenName> <seedTxHash> <seedIndex>
//
// Quorum (members, threshold, challengers, challenge threshold, challenge
// window) is read from RIFT_QUORUM_MEMBERS (comma-separated hex
// verification-key hashes), RIFT_QUORUM_THRESHOLD, RIFT_CHALLENGERS,
// RIFT_CHALLENGE_THRESHOLD, and RIFT_CHALLENGE_WINDOW_MS in .env.local --
// see .env.example. `members` and `challengers` are deliberately separate
// sets: the quorum that confirms a claim is not the quorum authorized to
// dispute it (spec/rift.md, F3).

function printStatus(): void {
  if (!hasBundledBlueprint()) {
    console.log("No blueprint bundled.");
    console.log(
      "Build the on-chain component first:  just -f ../on-chain/Justfile build",
    );
    return;
  }

  const { riftAsset } = getBundledValidators();
  console.log("Bundled on-chain blueprint:");
  console.log(`  rift_asset (mint + spend, one script): ${riftAsset.length} hex chars`);
  console.log("");

  const env = loadEnv();
  if (env.ok) {
    console.log("Environment ready. Commands:");
    console.log("  npx tsx src/cli.ts register <assetId> <tokenName> <seedTxHash> <seedIndex>");
    console.log("  npx tsx src/cli.ts propose <assetId> <tokenName> <seedTxHash> <seedIndex> <evidenceHash>");
    console.log("  npx tsx src/cli.ts confirm <assetId> <tokenName> <seedTxHash> <seedIndex>");
    console.log("  npx tsx src/cli.ts dispute <assetId> <tokenName> <seedTxHash> <seedIndex>");
    console.log("  npx tsx src/cli.ts finalize <assetId> <tokenName> <seedTxHash> <seedIndex>");
  } else {
    console.log("To submit transactions, set the following (see .env.example):");
    for (const key of env.missing) console.log(`  - ${key}`);
  }
}

function requireEnv() {
  if (!hasBundledBlueprint()) {
    throw new Error(
      "No blueprint bundled. Build on-chain first: " +
        "just -f ../on-chain/Justfile build",
    );
  }
  const env = loadEnv();
  if (!env.ok) {
    throw new Error(
      `Missing required configuration: ${env.missing.join(", ")}. ` +
        "See .env.example.",
    );
  }
  return env.env;
}

function requireQuorum() {
  const membersRaw = (process.env.RIFT_QUORUM_MEMBERS ?? "").trim();
  const thresholdRaw = (process.env.RIFT_QUORUM_THRESHOLD ?? "").trim();
  const challengersRaw = (process.env.RIFT_CHALLENGERS ?? "").trim();
  const challengeThresholdRaw = (process.env.RIFT_CHALLENGE_THRESHOLD ?? "").trim();
  const windowRaw = (process.env.RIFT_CHALLENGE_WINDOW_MS ?? "").trim();
  if (!membersRaw || !thresholdRaw || !challengersRaw || !challengeThresholdRaw || !windowRaw) {
    throw new Error(
      "Missing RIFT_QUORUM_MEMBERS / RIFT_QUORUM_THRESHOLD / RIFT_CHALLENGERS / " +
        "RIFT_CHALLENGE_THRESHOLD / RIFT_CHALLENGE_WINDOW_MS. See .env.example.",
    );
  }
  return {
    members: membersRaw.split(",").map((m) => m.trim()),
    threshold: Number(thresholdRaw),
    challengers: challengersRaw.split(",").map((c) => c.trim()),
    challengeThreshold: Number(challengeThresholdRaw),
    challengeWindowMs: Number(windowRaw),
  };
}

function assetParams(
  assetId: string,
  tokenName: string,
  seedTxHash: string,
  seedIndex: string,
): RiftAssetParams {
  return {
    seedUtxo: { txHash: seedTxHash, outputIndex: Number(seedIndex) },
    assetId,
    tokenName,
    quorum: requireQuorum(),
  };
}

async function register(assetId: string, tokenName: string, seedTxHash: string, seedIndex: string): Promise<void> {
  const env = requireEnv();
  const { contract, wallet, provider } = await createRiftContractFromEnv({ env });
  const address = await wallet.getChangeAddress();
  const topped = await topupOnDevnet(provider, address, "10000");
  if (topped) console.log(`Funded ${address.slice(0, 20)}… from the devnet faucet.`);

  const params = assetParams(assetId, tokenName, seedTxHash, seedIndex);
  const built = await contract.registerAsset(params);
  await built.sign();
  await built.submit();
  console.log(`Asset "${assetId}" registered at Active.`);
  console.log(`  tx: ${built.txHash}`);
}

async function withAssetUtxo(
  assetId: string,
  tokenName: string,
  seedTxHash: string,
  seedIndex: string,
  run: (ctx: {
    contract: RiftContract;
    params: RiftAssetParams;
    assetUtxo: UTxO;
  }) => Promise<void>,
): Promise<void> {
  const env = requireEnv();
  const { contract } = await createRiftContractFromEnv({ env });
  const params = assetParams(assetId, tokenName, seedTxHash, seedIndex);
  const { address, unit } = contract.getScripts(params);
  const assetUtxo = await contract.getAssetUtxo(address, unit);
  if (assetUtxo === undefined) {
    throw new Error(`No asset UTxO found for unit ${unit} at ${address}.`);
  }
  await run({ contract, params, assetUtxo });
}

// A single CLI mnemonic can only ever co-sign as one key, so it stands in
// here as "the attester" / "the quorum" for the whole demo -- a true
// multi-party quorum needs each member's own wallet to sign in turn.
async function propose(assetId: string, tokenName: string, seedTxHash: string, seedIndex: string, evidenceHash: string): Promise<void> {
  await withAssetUtxo(assetId, tokenName, seedTxHash, seedIndex, async ({ contract, params, assetUtxo }) => {
    const attesterKeyHash = await contract.getWalletKeyHash();
    const built = await contract.proposeAttestation(params, assetUtxo, evidenceHash, "Impaired", attesterKeyHash);
    await built.sign();
    await built.submit();
    console.log(`Attestation proposed for "${assetId}" (requesting Impaired).`);
    console.log(`  tx: ${built.txHash}`);
  });
}

async function confirm(assetId: string, tokenName: string, seedTxHash: string, seedIndex: string): Promise<void> {
  await withAssetUtxo(assetId, tokenName, seedTxHash, seedIndex, async ({ contract, params, assetUtxo }) => {
    const signerKeyHash = await contract.getWalletKeyHash();
    const built = await contract.quorumConfirm(params, assetUtxo, [signerKeyHash]);
    await built.sign();
    await built.submit();
    console.log(`Quorum confirmed the claim for "${assetId}".`);
    console.log(`  tx: ${built.txHash}`);
  });
}

async function dispute(assetId: string, tokenName: string, seedTxHash: string, seedIndex: string): Promise<void> {
  await withAssetUtxo(assetId, tokenName, seedTxHash, seedIndex, async ({ contract, params, assetUtxo }) => {
    const signerKeyHash = await contract.getWalletKeyHash();
    const built = await contract.dispute(params, assetUtxo, [signerKeyHash]);
    await built.sign();
    await built.submit();
    console.log(`Dispute filed for "${assetId}" -- reverted to Active.`);
    console.log(`  tx: ${built.txHash}`);
  });
}

async function finalize(assetId: string, tokenName: string, seedTxHash: string, seedIndex: string): Promise<void> {
  await withAssetUtxo(assetId, tokenName, seedTxHash, seedIndex, async ({ contract, params, assetUtxo }) => {
    const built = await contract.finalizeTransition(params, assetUtxo);
    await built.sign();
    await built.submit();
    console.log(`Transition finalized for "${assetId}".`);
    console.log(`  tx: ${built.txHash}`);
  });
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);

  switch (command) {
    case undefined:
    case "status":
      printStatus();
      break;
    case "register":
      if (args.length < 4) throw new Error("usage: register <assetId> <tokenName> <seedTxHash> <seedIndex>");
      await register(args[0]!, args[1]!, args[2]!, args[3]!);
      break;
    case "propose":
      if (args.length < 5) throw new Error("usage: propose <assetId> <tokenName> <seedTxHash> <seedIndex> <evidenceHash>");
      await propose(args[0]!, args[1]!, args[2]!, args[3]!, args[4]!);
      break;
    case "confirm":
      if (args.length < 4) throw new Error("usage: confirm <assetId> <tokenName> <seedTxHash> <seedIndex>");
      await confirm(args[0]!, args[1]!, args[2]!, args[3]!);
      break;
    case "dispute":
      if (args.length < 4) throw new Error("usage: dispute <assetId> <tokenName> <seedTxHash> <seedIndex>");
      await dispute(args[0]!, args[1]!, args[2]!, args[3]!);
      break;
    case "finalize":
      if (args.length < 4) throw new Error("usage: finalize <assetId> <tokenName> <seedTxHash> <seedIndex>");
      await finalize(args[0]!, args[1]!, args[2]!, args[3]!);
      break;
    default:
      throw new Error(`Unknown command "${command}". Use: status | register | propose | confirm | dispute | finalize`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
