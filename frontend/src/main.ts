import { BlockfrostProvider, BrowserWallet } from "@meshsdk/core";
import {
  AssetState,
  CreditGateContract,
  CreditGateParams,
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
const networkEl = $<HTMLDivElement>("network-info");
const operationsEl = $<HTMLUListElement>("operations");
const countdownPanel = $<HTMLParagraphElement>("challenge-countdown-panel");

let countdownTimer: number | undefined;
let latestDeadline = 0;
let refreshGeneration = 0;
let instanceGeneration = 0;

const stateEl = $<HTMLOutputElement>("asset-state");
const stateLabels: Record<AssetState, string> = {
  Active: "ACTIVE · Withdrawals enabled",
  UnderReview: "UNDER_REVIEW · Withdrawals paused",
  Impaired: "IMPAIRED · Withdrawals blocked",
};

function showAssetState(message: string, state?: AssetState): void {
  stateEl.textContent = message;
  stateEl.dataset.state = state ?? "";
}

const explorerTxUrl = (txHash: string): string =>
  `https://preprod.cardanoscan.io/transaction/${encodeURIComponent(txHash)}`;

function renderCountdown(): void {
  const countdownEl = $<HTMLSpanElement>("challenge-countdown");
  if (latestDeadline <= 0) {
    countdownEl.textContent = "No confirmed challenge window";
    return;
  }
  const remaining = Math.max(0, latestDeadline - Date.now());
  if (remaining === 0) {
    countdownEl.textContent = "Challenge window elapsed";
    return;
  }
  const totalSeconds = Math.ceil(remaining / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  countdownEl.textContent = `${hours}h ${minutes}m ${seconds}s remaining`;
}

function setChallengeDeadline(deadline: number): void {
  latestDeadline = deadline;
  if (countdownTimer !== undefined) window.clearInterval(countdownTimer);
  countdownPanel.hidden = deadline <= 0;
  renderCountdown();
  if (deadline > 0) countdownTimer = window.setInterval(renderCountdown, 1000);
}

function clearConnectionState(): void {
  ++instanceGeneration;
  showAssetState("Awaiting ledger read");
  ++refreshGeneration;
  contract = undefined;
  gateContract = undefined;
  wallet = undefined;
  provider = undefined;
  networkEl.textContent = "Provider network: not verified";
  $("wallet-info").textContent = "";
  setChallengeDeadline(0);
  operationsEl.replaceChildren();
}

function clearAssetIdentity(): void {
  showAssetState("Awaiting ledger read");
  networkEl.textContent = contract ? "Provider network: Cardano Preprod" : "Provider network: not verified";
  setChallengeDeadline(0);
}

function recordOperation(label: string, txHash: string): void {
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = explorerTxUrl(txHash);
  link.target = "_blank";
  link.rel = "noreferrer";
  link.textContent = `${label}: ${txHash}`;
  item.append(link);
  operationsEl.prepend(item);
}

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
let gateContract: CreditGateContract | undefined;
let provider: BlockfrostProvider | undefined;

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
      challengers: $<HTMLInputElement>("challengers").value.split(",").map((key) => key.trim()),
      challengeThreshold: $<HTMLInputElement>("challengeThreshold").valueAsNumber,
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

function requireGateContract(): CreditGateContract {
  if (!gateContract) throw new Error("Connect the wallet first.");
  return gateContract;
}

async function gateParams(): Promise<CreditGateParams> {
  const c = requireContract();
  const w = wallet!;
  const params = readParams();
  const { policyId } = c.getScripts(params);
  const beneficiaryAddress = await w.getChangeAddress();
  const beneficiaryKeyHash = await c.getWalletKeyHash();
  return {
    riftPolicyId: policyId,
    riftTokenName: params.tokenName,
    riftAssetId: params.assetId,
    beneficiaryKeyHash,
    beneficiaryAddress,
  };
}

// Pre-fill from VITE_BLOCKFROST_PROJECT_ID (see .env.example) if set; the
// field stays editable either way.
const prefilledProjectId = (import.meta.env.VITE_BLOCKFROST_PROJECT_ID as string | undefined) ?? "";
if (prefilledProjectId) {
  $<HTMLInputElement>("blockfrostProjectId").value = prefilledProjectId;
}

$("connect").addEventListener("click", async () => {
  clearConnectionState();
  try {
    setStatus("Connecting to Lace...");
    const candidateWallet = await BrowserWallet.enable("lace");
    const projectId = $<HTMLInputElement>("blockfrostProjectId").value.trim();
    if (!projectId) {
      throw new Error("Enter a Blockfrost project id or a Demeter port URL first.");
    }
    const candidateProvider = new BlockfrostProvider(projectId);
    const genesis = (await candidateProvider.get("genesis")) as { network_magic?: number };
    if (genesis.network_magic !== 1) {
      throw new Error("The provider is not Cardano Preprod (network_magic must be 1).");
    }
    const walletNetworkId = await candidateWallet.getNetworkId();
    if (walletNetworkId !== 0) {
      throw new Error("Connect a Cardano testnet wallet for Preprod.");
    }
    wallet = candidateWallet;
    provider = candidateProvider;
    contract = new RiftContract({ provider, network: "preprod", wallet });
    gateContract = new CreditGateContract({ provider, network: "preprod", wallet });
    networkEl.textContent = "Provider network: Cardano Preprod";
    const address = await wallet.getChangeAddress();
    const keyHash = await contract.getWalletKeyHash();
    $("wallet-info").textContent = `Connected: ${address}\nYour key hash: ${keyHash}`;
    setStatus(`Connected as ${address}`, "ok");
    const membersField = $<HTMLInputElement>("quorumMembers");
    if (!membersField.value.trim()) membersField.value = keyHash;
  } catch (e) {
    clearConnectionState();
    setStatus(String(e instanceof Error ? e.message : e), "err");
  }
});

function challengerError(): string {
  const { members, challengers, challengeThreshold } = readParams().quorum;
  if (challengers.some(key => !/^[0-9a-f]{56}$/.test(key))) {
    return "Enter a 56-character lowercase hex key hash for each challenger.";
  }
  if (challengers.some(key => members.some(member => member.toLowerCase() === key)) || new Set(challengers).size !== challengers.length) {
    return "Use distinct challenger keys separate from the attesters.";
  }
  if (!Number.isInteger(challengeThreshold) || challengeThreshold < 1 || challengeThreshold > challengers.length) {
    return "Choose a challenger threshold between 1 and the number of challengers.";
  }
  return "";
}

for (const id of ["refresh", "register", "financialOp", "propose", "confirm", "dispute", "finalize", "gateDeposit", "gateRelease"]) {
  $(id).addEventListener("click", (event) => {
    const error = contract ? challengerError() : "Connect the wallet first.";
    if (error) {
      event.stopImmediatePropagation();
      setStatus(error, "err");
    }
  });
}

for (const id of ["assetId", "tokenName", "seedTxHash", "seedIndex", "quorumMembers", "quorumThreshold", "challengeWindow", "challengers", "challengeThreshold"]) {
  $(id).addEventListener("input", () => {
    ++instanceGeneration;
    ++refreshGeneration;
    clearAssetIdentity();
    setStatus("Load the updated asset instance.");
  });
}

$("blockfrostProjectId").addEventListener("input", () => {
  clearConnectionState();
  setStatus("Connect to verify the provider.");
});

async function refreshAsset(): Promise<void> {
  const refreshId = ++refreshGeneration;
  clearAssetIdentity();
  showAssetState("Reading the ledger…");
  try {
    const c = requireContract();
    const params = readParams();
    const scripts = c.getScripts(params);
    networkEl.textContent =
      `Provider network: Cardano Preprod\nScript address: ${scripts.address}\nPolicy ID: ${scripts.policyId}`;
    setStatus(`Script address: ${scripts.address}\nPolicy ID: ${scripts.policyId}`);
    const utxo = await c.getAssetUtxo(scripts.address, scripts.unit);
    if (refreshId !== refreshGeneration) return;
    if (!utxo) {
      showAssetState("Asset not found");
      appendStatus("No asset UTxO found for these instance parameters.");
      return;
    }
    const datum = c.readDatum(utxo);
    showAssetState(stateLabels[datum.state], datum.state);
    const reviewDetails =
      datum.state === "UnderReview"
        ? ` (confirmed=${datum.confirmed}, requested=${datum.requestedState}` +
          (datum.confirmed ? `, deadline=${datum.challengeDeadline}` : "") +
          ")"
        : "";
    appendStatus(`Current state: ${datum.state}${reviewDetails}`, "ok");
    setChallengeDeadline(
      datum.state === "UnderReview" && datum.confirmed ? datum.challengeDeadline : 0,
    );
  } catch (e) {
    if (refreshId !== refreshGeneration) return;
    clearAssetIdentity();
    showAssetState("Ledger read unavailable");
    setStatus(String(e instanceof Error ? e.message : e), "err");
  }
}

$("refresh").addEventListener("click", refreshAsset);

async function submit(build: () => Promise<{ sign: () => Promise<unknown>; submit: () => Promise<unknown>; txHash: string }>, label: string) {
  try {
    const submittedInstance = instanceGeneration;
    const submittedProvider = provider;
    setStatus(`Building ${label}...`);
    const built = await build();
    await built.sign();
    await built.submit();
    setStatus(`${label} submitted: ${built.txHash}`, "ok");
    recordOperation(label, built.txHash);
    submittedProvider?.onTxConfirmed(built.txHash, () => {
      if (submittedInstance === instanceGeneration) void refreshAsset();
    }, 36);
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

$("gateDeposit").addEventListener("click", async () => {
  const gate = requireGateContract();
  const gp = await gateParams();
  const quantity = $<HTMLInputElement>("gateDepositAmount").value.trim() || "3000000";
  void submit(() => gate.deposit(gp, [{ unit: "lovelace", quantity }]), "deposit escrow");
});

$("gateRelease").addEventListener("click", async () => {
  const c = requireContract();
  const gate = requireGateContract();
  if (!provider) throw new Error("Connect the wallet first.");
  const gp = await gateParams();
  const params = readParams();
  const riftScripts = c.getScripts(params);
  const riftUtxo = await c.getAssetUtxo(riftScripts.address, riftScripts.unit);
  if (!riftUtxo) return setStatus("No RIFT asset UTxO found -- register first.", "err");
  const gateAddress = gate.getScripts(gp).address;
  const escrowUtxos = await provider.fetchAddressUTxOs(gateAddress);
  const escrowUtxo = escrowUtxos[0];
  if (!escrowUtxo) return setStatus("No escrow UTxO found -- deposit first.", "err");
  void submit(() => gate.release(gp, escrowUtxo, riftUtxo), "release escrow");
});
