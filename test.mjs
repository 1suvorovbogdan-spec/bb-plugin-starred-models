import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import { createElement as h } from "react";
import { mount } from "./picker.ts";
const { window } = new JSDOM('<div id="root"></div>', {
  url: "https://test.invalid/",
});
for (const k of [
  "window",
  "localStorage",
  "document",
  "HTMLElement",
  "Element",
  "MutationObserver",
  "AbortController",
])
  globalThis[k] = window[k];
const { createRoot } = await import("react-dom/client");
const { flushSync, createPortal } = await import("react-dom");
const root = createRoot(document.getElementById("root"));
const $ = (q) => document.querySelector(q);
const row = { value: "a", label: "Alpha" },
  more = { value: "b", label: "Beta" };
let selections = [];
function Menu(p) {
  return h(
    "div",
    { role: "dialog" },
    h(
      "div",
      { role: "group" },
      ["X", "Y"].map((id) =>
        h(
          "button",
          {
            key: id,
            title: id,
            "aria-pressed": p.providerId === id,
            onClick: () => render({ providerId: id }),
          },
          id,
        ),
      ),
    ),
    p.listboxId &&
      h("input", { role: "combobox", "aria-controls": p.listboxId }),
    h(
      "div",
      {},
      h(
        "div",
        {
          key: p.providerId,
          className: "overscroll-contain",
          role: p.listboxId ? "listbox" : undefined,
          id: p.listboxId,
          "aria-label": p.listboxId ? "Models" : undefined,
        },
        p.navRows.map((r, i) =>
          h(
            "button",
            {
              key: i,
              disabled: p.selectionBlocked,
              id: p.optionId(i),
              onClick: () => p.onModelSelect(r.option.value),
            },
            r.option.label,
          ),
        ),
        h(
          "button",
          { "aria-expanded": "true", "aria-controls": "more" },
          "More models",
        ),
      ),
    ),
    createPortal(
      h(
        "div",
        { id: "more" },
        h(
          "button",
          {},
          h("span", { className: "truncate", title: "Beta" }, "Beta"),
        ),
      ),
      document.body,
    ),
  );
}
const wait = () => new Promise((r) => setTimeout(r, 5));
async function render(override = {}) {
  flushSync(() =>
    root.render(
      h(Menu, {
        providerId: "X",
        listboxId: "models",
        optionId: (i) => "menu-opt-" + i,
        navRows: [{ kind: "model", option: row }],
        moreModelOptions: [more],
        onModelSelect: (v) => selections.push(v),
        ...override,
      }),
    ),
  );
  await wait();
}
let stop = mount();
await render();
assert.equal($(".bmf-list").hidden, true);
$("#more .bmf-star").click();
$("#menu-opt-0 .bmf-star").click();
assert.deepEqual(selections, []);
stop();
assert.equal($(".bmf-star"), null);
stop = mount();
assert.equal($(".bmf-list").hidden, false);
assert.equal(document.querySelectorAll(".bmf-pick").length, 2);
$(".bmf-list div:nth-child(2) .bmf-star").click();
assert.equal($(".bmf-pick").title, "Beta");
$("input").dispatchEvent(
  new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
);
assert.deepEqual(selections, ["b"]);
await render({ providerId: "Y", listboxId: undefined });
assert.equal($(".bmf-list").hidden, false);
assert.equal($("[role=group]").firstElementChild.className, "bmf-tab");
$("[title=Y]").click();
await wait();
$("#menu-opt-0 .bmf-star").click();
$(".bmf-tab").click();
assert.deepEqual(
  [...document.querySelectorAll(".bmf-provider")].map((b) => b.textContent),
  ["X", "Y"],
);
$(".bmf-pick").click();
await wait();
assert.equal($("[title=X]").getAttribute("aria-pressed"), "true");
assert.deepEqual(selections, ["b", "b"]);
$(".bmf-list .bmf-star").click();
await render({ listboxId: undefined, providerId: "Y" });
assert.equal($(".bmf-list").hidden, false);
await render({ providerId: "Y", moreModelOptions: [], navRows: [] });
assert.ok($(".bmf-pick").disabled);
await render({ providerId: "Y", selectionBlocked: true });
assert.ok($(".bmf-pick").disabled);
await render({ providerId: "Y" });
$(".bmf-pick").click();
assert.deepEqual(selections, ["b", "b", "a"]);
root.unmount();
await wait();
stop();
assert.equal($(".bmf-tab"), null);
console.log("Passed");
