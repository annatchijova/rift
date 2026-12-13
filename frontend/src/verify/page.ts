// DOM wiring for verify.html. All output is written with textContent or
// created element by element: nothing an endpoint answers is parsed as HTML.

import {
  parseTxHashes,
  validateInput,
  verifyAsset,
  type FetchLike,
  type InputErrors,
  type TxReport,
  type UtxoReport,
  type Verdict,
  type VerifyInput,
  type VerifyReport,
} from "./ledger";
import type { RiftDatum } from "./rift-datum";

export interface VerifierDeps {
  fetchFn: FetchLike;
  now: () => Date;
}

interface Preset {
  address: string;
  unit: string;
  txHashes: string[];
}

// The two instances deployed on preprod, as recorded in README.md
// ("Deployment (preprod)") and spec/rift.md sections 8.3 and 8.4.
const PRESETS: Record<string, Preset> = {
  "preset-house-001": {
    address: "addr_test1wp50qtknllvfylue79a52vngxnycv288t2v42a7xdxlflasfnhamr",
    unit: "68f02ed3ffd8927f99f17b45326834c98628e75a995577c669be9ff652696674486f757365303031",
    txHashes: [
      "1ec4c07bedc9ba15ca8baa27431c021ccb98337b96a2f8fc0181b5763d30386e",
      "f493ee2d961c99ec35d8b207fb0071a1be6f96f591e8bfd01d0e7f9c40008fb9",
      "d0cfaa142d71264b0920918196fbae6291d8c890e46d97eb0738d71f14803546",
      "21a053cc2815f3581ca3ef2d6855d250bbaa96ed1b21e88aef30b22d85173bba",
    ],
  },
  "preset-house-demo": {
    address: "addr_test1wzzu0kv332axw9ascw2duta9yc5w5pnzacfnvq8gkeryr5gy27veu",
    unit: "85c7d9918aba6717b0c394de2fa52628ea0662ee133600e8b64641d152696674486f75736544656d6f",
    txHashes: [
      "98345f2717658fcf835433efe681d131941c40d410c07856becb5f1b54c41b02",
      "ff4c93c5bf0eb98727cf3ad006d3f2dd48837e4f5a88e2a0fd8b5f59be3d75df",
      "aaa0518782c60b9cb3cee46106131f5b17529ce07463efe6b5ad211dee3568c7",
      "8ac62c3048efcdd055512c37bc9af42efc8a37e01136535a483a7d9c4d0e4b23",
    ],
  },
};

const VERDICT_LABEL: Record<Verdict, string> = {
  verified: "Verified",
  warning: "Warning",
  failed: "Failed",
};

const FIELD_IDS = {
  provider: "provider",
  address: "address",
  unit: "unit",
  txHashes: "txHashes",
} as const;

type FieldName = keyof typeof FIELD_IDS;

const explorerTxUrl = (txHash: string): string =>
  `https://preprod.cardanoscan.io/transaction/${encodeURIComponent(txHash)}`;

function stateMeaning(datum: RiftDatum): string {
  if (datum.state === "Active") return "Financial operation allowed.";
  if (datum.state === "Impaired") return "Financial operation rejected. Terminal in this version.";
  return datum.confirmed
    ? "Financial operation refused. The quorum confirmed the claim; it can be finalized once the challenge deadline has passed."
    : "Financial operation refused. The claim is proposed and not yet confirmed by the quorum.";
}

const STATE_LABEL: Record<RiftDatum["state"], string> = {
  Active: "ACTIVE",
  UnderReview: "UNDER REVIEW",
  Impaired: "IMPAIRED",
};

const STATE_EFFECT: Record<RiftDatum["state"], string> = {
  Active: "Financial operation allowed",
  UnderReview: "Financial operation paused",
  Impaired: "Financial operation rejected",
};

function deadlineText(deadline: bigint): string {
  if (deadline === 0n) return "0 (unset)";
  // Beyond this, Date cannot represent the instant; show the raw value only.
  if (deadline > 8_640_000_000_000_000n) return `${deadline}`;
  return `${deadline} (${new Date(Number(deadline)).toISOString()})`;
}

export function initVerifier(doc: Document, deps: VerifierDeps): void {
  const byId = <T extends HTMLElement>(id: string): T => {
    const found = doc.getElementById(id);
    if (!found) throw new Error(`missing #${id}`);
    return found as T;
  };

  const el = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    text?: string,
    className?: string,
  ): HTMLElementTagNameMap[K] => {
    const node = doc.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  };

  const form = byId<HTMLFormElement>("verify-form");
  const submitButton = byId<HTMLButtonElement>("verify-submit");
  const statusEl = byId<HTMLDivElement>("verify-status");
  const detailsEl = byId<HTMLDivElement>("verify-details");
  const field = (name: FieldName) => byId<HTMLInputElement | HTMLTextAreaElement>(FIELD_IDS[name]);

  let running = false;

  function showFieldErrors(errors: InputErrors): void {
    let first: HTMLElement | undefined;
    for (const name of Object.keys(FIELD_IDS) as FieldName[]) {
      const input = field(name);
      const errorEl = byId<HTMLParagraphElement>(`${FIELD_IDS[name]}-error`);
      const message = errors[name];
      errorEl.textContent = message ?? "";
      errorEl.hidden = !message;
      if (message) {
        input.setAttribute("aria-invalid", "true");
        first ??= input;
      } else {
        input.removeAttribute("aria-invalid");
      }
    }
    first?.focus();
  }

  function setVerdict(verdict: Verdict | null, label: string, summary: string, reasons: string[]): void {
    if (verdict) statusEl.dataset.verdict = verdict;
    else delete statusEl.dataset.verdict;
    const children: HTMLElement[] = [el("p", label, "verdict-label")];
    if (summary) children.push(el("p", summary));
    if (reasons.length > 0) {
      const list = el("ul");
      for (const reason of reasons) list.append(el("li", reason));
      children.push(list);
    }
    statusEl.replaceChildren(...children);
  }

  function row(list: HTMLDListElement, term: string, value: string): void {
    list.append(el("dt", term), el("dd", value));
  }

  // Copy control for a public identifier (an address, a unit, a tx hash).
  // Nothing secret is ever rendered on this page, so there is nothing here
  // that should not be copyable.
  function copyButton(value: string, what: string): HTMLButtonElement {
    const button = el("button", "Copy", "btn-small copy-btn");
    button.type = "button";
    button.setAttribute("aria-label", `Copy ${what}`);
    button.addEventListener("click", () => {
      void navigator.clipboard
        .writeText(value)
        .then(() => {
          button.dataset.copied = "true";
          button.textContent = "Copied";
        })
        .catch(() => {
          button.textContent = "Press Ctrl+C";
        })
        .finally(() => {
          doc.defaultView?.setTimeout(() => {
            delete button.dataset.copied;
            button.textContent = "Copy";
          }, 2000);
        });
    });
    return button;
  }

  function copyRow(list: HTMLDListElement, term: string, value: string): void {
    const wrap = el("div", undefined, "copy-row");
    wrap.append(el("span", value, "copy-value"), copyButton(value, term));
    const dd = el("dd");
    dd.append(wrap);
    list.append(el("dt", term), dd);
  }

  // The recorded state is the answer most readers came for, so it is stated
  // once, large, with its consequence -- and with the limit of the claim.
  function renderStateHeadline(datum: RiftDatum): HTMLElement {
    const box = el("div", undefined, "state-headline");
    box.dataset.state = datum.state;
    box.append(
      el("span", STATE_LABEL[datum.state], "state-label"),
      el("span", STATE_EFFECT[datum.state], "state-effect"),
      el("span", stateMeaning(datum), "state-caveat"),
      el(
        "span",
        "This is the state recorded on-chain by an authorized determination. It is not a verified physical condition of the asset.",
        "state-caveat",
      ),
    );
    return box;
  }

  function renderUtxo(utxo: UtxoReport): HTMLElement {
    const section = el("section");
    section.append(el("h3", "State UTxO"));

    if (utxo.datum) section.append(renderStateHeadline(utxo.datum));

    const list = el("dl", undefined, "datum-list");
    copyRow(list, "output", `${utxo.txHash}#${utxo.outputIndex}`);
    if (utxo.datum) {
      const d = utxo.datum;
      copyRow(list, "asset_id", d.assetId.text ?? `0x${d.assetId.hex}`);
      row(list, "state", d.state);
      row(list, "meaning", stateMeaning(d));
      row(list, "evidence_hash", d.evidenceHash.hex === "" ? "(empty)" : (d.evidenceHash.text ?? `0x${d.evidenceHash.hex}`));
      row(list, "requested_state", d.requestedState);
      row(list, "confirmed", String(d.confirmed));
      row(list, "challenge_deadline", deadlineText(d.challengeDeadline));
    } else {
      row(list, "error", utxo.error ?? "Unknown error");
    }

    // The decoded fields and the raw bytes stay one click away rather than
    // competing with the state for attention. Open by default when there is
    // no decoded datum, because then the error is the whole result.
    const details = el("details", undefined, "tech-details");
    details.open = !utxo.datum;
    const summary = el("summary", "Decoded datum and raw CBOR");
    const body = el("div", undefined, "tech-body");
    body.append(list);
    if (utxo.datumHex) {
      body.append(
        el("p", "Raw inline datum (CBOR, hex), so the decoding above can be checked by hand:", "hint"),
        el("pre", utxo.datumHex, "raw-hex"),
      );
    }
    details.append(summary, body);
    section.append(details);
    return section;
  }

  function renderTxs(txs: TxReport[]): HTMLElement {
    const section = el("section");
    section.append(el("h3", "Transaction lookups"));
    const wrap = el("div", undefined, "table-wrap");
    const table = el("table");
    const head = el("tr");
    for (const title of ["Transaction", "Block", "Slot", "valid_contract", "Fees (lovelace)"]) {
      const th = el("th", title);
      th.scope = "col";
      head.append(th);
    }
    const thead = el("thead");
    thead.append(head);
    const tbody = el("tbody");
    for (const tx of txs) {
      const tr = el("tr");
      const hashCell = el("th");
      hashCell.scope = "row";
      const link = el("a", tx.hash, "mono");
      link.href = explorerTxUrl(tx.hash);
      const cellRow = el("div", undefined, "copy-row");
      cellRow.append(link, copyButton(tx.hash, "transaction hash"));
      hashCell.append(cellRow);
      tr.append(hashCell);
      if (tx.error) {
        const cell = el("td", `Lookup failed: ${tx.error}`);
        cell.colSpan = 4;
        tr.append(cell);
      } else {
        tr.append(
          el("td", tx.blockHeight === null ? "not reported" : String(tx.blockHeight)),
          el("td", tx.slot === null ? "not reported" : String(tx.slot)),
          el("td", tx.validContract === null ? "not reported" : String(tx.validContract)),
          el("td", tx.fees ?? "not reported"),
        );
      }
      tbody.append(tr);
    }
    table.append(thead, tbody);
    wrap.append(table);
    section.append(wrap);
    return section;
  }

  function renderReport(report: VerifyReport): void {
    setVerdict(report.verdict, VERDICT_LABEL[report.verdict], report.summary, report.reasons);
    const parts: HTMLElement[] = report.utxos.map(renderUtxo);
    if (report.txs.length > 0) parts.push(renderTxs(report.txs));
    parts.push(
      el(
        "p",
        `Endpoint: ${report.endpointLabel}. UTxOs read at this address: ${report.utxosScanned}` +
          `${report.listingComplete ? "" : " (listing incomplete)"}. Read at ${deps.now().toISOString()}.`,
        "hint",
      ),
    );
    detailsEl.replaceChildren(...parts);
  }

  function readInput(): VerifyInput {
    return {
      provider: field("provider").value,
      address: field("address").value,
      unit: field("unit").value,
      txHashes: parseTxHashes(field("txHashes").value),
    };
  }

  for (const [buttonId, preset] of Object.entries(PRESETS)) {
    byId<HTMLButtonElement>(buttonId).addEventListener("click", () => {
      field("address").value = preset.address;
      field("unit").value = preset.unit;
      field("txHashes").value = preset.txHashes.join("\n");
      showFieldErrors({});
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (running) return;
    const input = readInput();
    const errors = validateInput(input);
    showFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    running = true;
    submitButton.disabled = true;
    detailsEl.replaceChildren();
    setVerdict(null, "Reading the ledger...", "", []);
    void verifyAsset(input, deps.fetchFn)
      .then(renderReport)
      .catch((e: unknown) => {
        setVerdict("failed", VERDICT_LABEL.failed, "The verification did not complete.", [
          e instanceof Error ? e.message : String(e),
        ]);
      })
      .finally(() => {
        running = false;
        submitButton.disabled = false;
      });
  });
}
