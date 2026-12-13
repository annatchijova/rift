// Behaviour for faq.html: local search, expand/collapse all, and deep links.
//
// Everything here is progressive enhancement over markup that already works:
// with scripting disabled the questions are still present, still readable and
// still individually linkable, because each one is a real <details> with an
// id. This file never fetches anything and never writes to storage.

// The few strings this script generates itself. Everything else on the page
// is already in the markup, in the language of the page.
const T =
  document.documentElement.lang.startsWith("es")
    ? {
        all: (n: number) => `${n} preguntas.`,
        some: (visible: number, n: number, q: string) =>
          `${visible} de ${n} preguntas coinciden con "${q}".`,
        expand: "Expandir todo",
        collapse: "Contraer todo",
        permalink: "Enlace a esta pregunta",
      }
    : {
        all: (n: number) => `${n} questions.`,
        some: (visible: number, n: number, q: string) =>
          `${visible} of ${n} questions match "${q}".`,
        expand: "Expand all",
        collapse: "Collapse all",
        permalink: "Link to this question",
      };

const entries = Array.from(document.querySelectorAll<HTMLDetailsElement>(".faq-entry"));
const sections = Array.from(document.querySelectorAll<HTMLElement>(".faq-section"));
const search = document.getElementById("faq-search") as HTMLInputElement | null;
const count = document.getElementById("faq-count");
const empty = document.getElementById("faq-empty");
const toggleAll = document.getElementById("faq-toggle-all") as HTMLButtonElement | null;

// Searching the rendered text means the answers are matched too, not only the
// question titles -- a reader looking for "collusion" or "Lace" should find
// the answer that discusses it.
const haystacks = new Map<HTMLDetailsElement, string>(
  entries.map((entry) => [entry, (entry.textContent ?? "").toLowerCase()]),
);

function applyFilter(raw: string): void {
  const query = raw.trim().toLowerCase();
  let visible = 0;

  for (const entry of entries) {
    const matches = query === "" || (haystacks.get(entry) ?? "").includes(query);
    entry.hidden = !matches;
    if (matches) visible += 1;
    // A search result is only useful opened; leave the reader's own
    // open/closed choices alone once the query is cleared.
    if (query !== "" && matches) entry.open = true;
  }

  for (const section of sections) {
    const anyVisible = section.querySelector<HTMLDetailsElement>(".faq-entry:not([hidden])") !== null;
    section.hidden = !anyVisible;
  }

  if (count) {
    count.textContent =
      query === "" ? T.all(entries.length) : T.some(visible, entries.length, raw.trim());
  }
  if (empty) empty.hidden = visible !== 0;
}

function setToggleLabel(expanded: boolean): void {
  if (!toggleAll) return;
  toggleAll.textContent = expanded ? T.collapse : T.expand;
  toggleAll.setAttribute("aria-expanded", String(expanded));
}

search?.addEventListener("input", () => applyFilter(search.value));

toggleAll?.addEventListener("click", () => {
  const expand = toggleAll.getAttribute("aria-expanded") !== "true";
  for (const entry of entries) {
    if (!entry.hidden) entry.open = expand;
  }
  setToggleLabel(expand);
});

// A link to #q-23 should land on an open question, not a closed summary.
function openFromHash(): void {
  const id = window.location.hash.slice(1);
  if (!id) return;
  const target = document.getElementById(id);
  if (target instanceof HTMLDetailsElement && target.classList.contains("faq-entry")) {
    target.open = true;
    target.scrollIntoView({ block: "start" });
  }
}

window.addEventListener("hashchange", openFromHash);

// Give each question a copyable link of its own without adding a control to
// every summary: clicking the number sets the hash.
for (const entry of entries) {
  const num = entry.querySelector<HTMLElement>(".q-num");
  const link = document.createElement("a");
  if (!num || !entry.id) continue;
  link.href = `#${entry.id}`;
  link.className = "q-num-link";
  link.title = T.permalink;
  link.textContent = num.textContent ?? "";
  link.addEventListener("click", (event) => {
    // The summary would otherwise toggle the details shut again.
    event.stopPropagation();
  });
  num.replaceChildren(link);
}

setToggleLabel(false);
applyFilter(search?.value ?? "");
openFromHash();
