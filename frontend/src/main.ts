import { BlockfrostProvider, BrowserWallet } from "@meshsdk/core";
import {
  AssetState,
  RiftAssetParams,
  RiftContract,
} from "rift-off-chain";

// Demo frontend: a CIP-30 wallet (Lace) connects in the browser, signs every
// transaction itself, and RiftContract (unchanged from the off-chain library,
// imported as-is -- it has no Node-only dependencies) builds against preprod
// via Blockfrost. This satisfies the hackathon rule that the frontend "runs
// against preprod with a single command" (`just frontend`) and "accepts an
// externally provided preprod provider key": the Blockfrost project id is
// typed into the page, never hardcoded.

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el as T;
};

const statusEl = $<HTMLDivElement>("status");

function setStatus(text: string, kind: "ok" | "err" | "" = ""): void {
  statusEl.textContent = text;
  statusEl.className = kind;
}

function appendStatus(text: string, kind: "ok" | "err" | "" = ""): void {
  statusEl.textContent = `${statusEl.textContent}\n${text}`;
  statusEl.className = kind;
}

let wallet: BrowserWallet | undefined;
let contract: RiftContract | undefined;

function readParams(): RiftAssetParams {
  const membersRaw = $<HTMLInputElement>("quorumMembers").value.trim();
  return {
    seedUtxo: {
      txHash: $<HTMLInputElement>("seedTxHash").value.trim(),
      outputIndex: Number($<HTMLInputElement>("seedIndex").value.trim() || "0"),
    },
    assetId: $<HTMLInputElement>("assetId").value.trim(),
    tokenName: $<HTMLInputElement>("tokenName").value.trim(),
    quorum: {
      members: membersRaw ? membersRaw.split(",").map((m) => m.trim()) : [],
      threshold: Number($<HTMLInputElement>("quorumThreshold").value.trim() || "1"),
      challengeWindowMs: Number(
        $<HTMLInputElement>("challengeWindow").value.trim() || "3600000",
      ),
    },
  };
}

function requireContract(): RiftContract {
  if (!contract) throw new Error("Connect the wallet first.");
  return contract;
}

// Pre-fill from VITE_BLOCKFROST_PROJECT_ID (see .env.example) if set; the
// field stays editable either way.
const prefilledProjectId = (import.meta.env.VITE_BLOCKFROST_PROJECT_ID as string | undefined) ?? "";
if (prefilledProjectId) {
  $<HTMLInputElement>("blockfrostProjectId").value = prefilledProjectId;
}

$("connect").addEventListener("click", async () => {
  try {
    setStatus("Connecting to Lace...");
    wallet = await BrowserWallet.enable("lace");
    const projectId = $<HTMLInputElement>("blockfrostProjectId").value.trim();
    if (!projectId) {
      throw new Error("Enter a Blockfrost project id or a Demeter port URL first.");
    }
    const provider = new BlockfrostProvider(projectId);
    contract = new RiftContract({ provider, network: "preprod", wallet });
    const address = await wallet.getChangeAddress();
    const keyHash = await contract.getWalletKeyHash();
    $("wallet-info").textContent = `Connected: ${address}\nYour key hash: ${keyHash}`;
    setStatus(`Connected as ${address}`, "ok");
    const membersField = $<HTMLInputElement>("quorumMembers");
    if (!membersField.value.trim()) membersField.value = keyHash;
  } catch (e) {
    setStatus(String(e instanceof Error ? e.message : e), "err");
  }
});

$("refresh").addEventListener("click", async () => {
  try {
    const c = requireContract();
    const params = readParams();
    const scripts = c.getScripts(params);
    setStatus(`Script address: ${scripts.address}\nUnit: ${scripts.unit}`);
    const utxo = await c.getAssetUtxo(scripts.address, scripts.unit);
    if (!utxo) {
      appendStatus("No asset UTxO found yet -- register it first.");
      return;
    }
    const datum = c.readDatum(utxo);
    appendStatus(
      `Current state: ${datum.state}` +
        (datum.state === "UnderReview"
          ? ` (confirmed=${datum.confirmed}, requested=${datum.requestedState}, deadline=${datum.challengeDeadline})`
          : ""),
      "ok",
    );
  } catch (e) {
    setStatus(String(e instanceof Error ? e.message : e), "err");
  }
});

async function submit(build: () => Promise<{ sign: () => Promise<unknown>; submit: () => Promise<unknown>; txHash: string }>, label: string) {
  try {
    setStatus(`Building ${label}...`);
    const built = await build();
    await built.sign();
    await built.submit();
    setStatus(`${label} submitted: ${built.txHash}`, "ok");
  } catch (e) {
    setStatus(String(e instanceof Error ? e.message : e), "err");
  }
}

$("register").addEventListener("click", () => {
  const c = requireContract();
  const params = readParams();
  void submit(() => c.registerAsset(params), "register");
});

$("financialOp").addEventListener("click", async () => {
  const c = requireContract();
  const params = readParams();
  const scripts = c.getScripts(params);
  const utxo = await c.getAssetUtxo(scripts.address, scripts.unit);
  if (!utxo) return setStatus("No asset UTxO found -- register first.", "err");
  void submit(() => c.requestFinancialOperation(params, utxo), "financial operation");
});

$("propose").addEventListener("click", async () => {
  const c = requireContract();
  const params = readParams();
  const scripts = c.getScripts(params);
  const utxo = await c.getAssetUtxo(scripts.address, scripts.unit);
  if (!utxo) return setStatus("No asset UTxO found -- register first.", "err");
  const evidenceHash = $<HTMLInputElement>("evidenceHash").value.trim();
  const requestedState: AssetState = "Impaired";
  // The connected wallet signs as the attester -- fine for this
  // single-wallet demo; a true multi-party quorum needs each member's own
  // wallet to co-sign (see on-chain/validators/rift.ak and docs/TOOLS.md).
  const attesterKeyHash = await c.getWalletKeyHash();
  void submit(
    () => c.proposeAttestation(params, utxo, evidenceHash, requestedState, attesterKeyHash),
    "propose attestation",
  );
});

$("confirm").addEventListener("click", async () => {
  const c = requireContract();
  const params = readParams();
  const scripts = c.getScripts(params);
  const utxo = await c.getAssetUtxo(scripts.address, scripts.unit);
  if (!utxo) return setStatus("No asset UTxO found -- register first.", "err");
  // The contract sets the transaction's own validity upper bound and
  // computes the resulting challenge_deadline to match -- no guessing here.
  const signerKeyHash = await c.getWalletKeyHash();
  void submit(() => c.quorumConfirm(params, utxo, [signerKeyHash]), "quorum confirm");
});

$("dispute").addEventListener("click", async () => {
  const c = requireContract();
  const params = readParams();
  const scripts = c.getScripts(params);
  const utxo = await c.getAssetUtxo(scripts.address, scripts.unit);
  if (!utxo) return setStatus("No asset UTxO found -- register first.", "err");
  const signerKeyHash = await c.getWalletKeyHash();
  void submit(() => c.dispute(params, utxo, [signerKeyHash]), "dispute");
});

$("finalize").addEventListener("click", async () => {
  const c = requireContract();
  const params = readParams();
  const scripts = c.getScripts(params);
  const utxo = await c.getAssetUtxo(scripts.address, scripts.unit);
  if (!utxo) return setStatus("No asset UTxO found -- register first.", "err");
  void submit(() => c.finalizeTransition(params, utxo), "finalize transition");
});
