type Model = {
  value: string;
  label: string;
  disabled?: boolean;
  routeProviderId?: string;
};
type Menu = {
  providerLabel?: string;
  navRows: { kind: string; option?: Model }[];
  moreModelOptions: Model[];
  providerId: string;
  optionId: (index: number) => string;
  onModelSelect: (value: string) => void;
  selectionBlocked: boolean;
  modelValue: string;
  modelIsLoading: boolean;
  isPreviewing: boolean;
};

// BB 0.52 provides no picker slot. Read the mounted menu's current props,
// including the entries in the lazy More models portal. Never mutate React.
type Fiber = {
  return?: Fiber;
  alternate?: Fiber;
  memoizedProps?: Partial<Menu>;
};
function menuOf(node: Element): Menu | undefined {
  const keys = Object.keys(node);
  const read = (prefix: string) =>
    Reflect.get(node, keys.find((k) => k.startsWith(prefix)) ?? "");
  let f: Fiber | undefined = read("__reactFiber$");
  if (f && f.memoizedProps !== read("__reactProps$")) f = f.alternate;
  for (let i = 0; f && i < 60; i++, f = f.return) {
    const p = f.memoizedProps;
    if (
      p &&
      Array.isArray(p.navRows) &&
      Array.isArray(p.moreModelOptions) &&
      typeof p.optionId === "function" &&
      typeof p.onModelSelect === "function" &&
      typeof p.providerId === "string"
    )
      return p as Menu;
  }
}
const key = "bb-model-favorites.v1";
function load(): Set<string> {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(data))
      return new Set(data.filter((x) => typeof x === "string"));
  } catch {}
  return new Set();
}
function split(k: string): [string, string] {
  try {
    const v = JSON.parse(k);
    if (
      Array.isArray(v) &&
      v.length === 2 &&
      v.every((x) => typeof x === "string")
    )
      return [v[0], v[1]];
  } catch {}
  return ["", ""];
}
function buttons(group: Element | null) {
  const map = new Map<string, HTMLButtonElement>();
  for (const btn of group?.querySelectorAll<HTMLButtonElement>(
    "button[title][aria-pressed]:not(.bmf-tab)",
  ) ?? []) {
    const key = Object.keys(btn).find((k) => k.startsWith("__reactFiber$"));
    if (key) {
      const id = Reflect.get(btn, key)?.key;
      if (typeof id === "string") map.set(id, btn);
    }
  }
  return map;
}
const css = `
.bmf-tab,.bmf-pick,.bmf-star{background:transparent;color:inherit;cursor:pointer;border:none;font:inherit}
.bmf-tab{display:grid;place-items:center;align-self:stretch;width:28px;flex-shrink:0;font-size:19px;border-bottom:2px solid transparent;opacity:.7}
.bmf-tab[aria-pressed=true]{border-bottom-color:currentColor;opacity:1}
[role=group]:has(>.bmf-tab[aria-pressed=true])>button:not(.bmf-tab){border-bottom-color:transparent!important;opacity:.7}
.bmf-tab:hover,.bmf-pick:hover,.bmf-star:hover{background:color-mix(in srgb,currentColor 10%,transparent);opacity:1}
.bmf-provider{font-size:11px;opacity:.6;max-width:38%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.bmf-star{display:inline-grid;place-items:center;line-height:1;font-size:17px;width:26px;height:24px;border-radius:5px;flex:none;opacity:.65}
.bmf-star[aria-pressed=true]{color:light-dark(#a15a00,#ffbf40);opacity:1}
button:has(>.bmf-star){padding-right:34px!important}
button>.bmf-star{position:absolute;right:4px;top:50%;transform:translateY(-50%)}
.bmf-list{overflow-y:auto;min-height:0;max-height:16rem;padding:0 6px 5px;font-size:12px}
.bmf-list>div{display:flex;align-items:center}
.bmf-pick{text-overflow:ellipsis;overflow:hidden;white-space:nowrap;flex:1;min-width:0;text-align:left;border-radius:5px;padding:6px}
.bmf-pick:disabled{opacity:.5;cursor:default}
.bmf-hidden{display:none!important}
`;
const make = (tag: string, cls: string, label = "") => {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = label;
  if (tag === "button") el.setAttribute("type", "button");
  return el;
};

export function mount() {
  const style = make("style", "bmf-style", css);
  document.head.append(style);
  const panels = new Map<
    Element,
    {
      bar: HTMLElement;
      group: Element | null;
      body: HTMLElement;
      only: boolean;
      provider: string;
      signature: string;
    }
  >();
  const abort = new AbortController();
  const options = { signal: abort.signal, capture: true };
  let saved = load(),
    failed = false;
  const native = new WeakSet<Element>();
  const names = new Map<string, string>();
  try {
    const labels = JSON.parse(localStorage.getItem(key + ".names") || "[]");
    if (Array.isArray(labels))
      for (const pair of labels)
        if (Array.isArray(pair) && pair.every((v) => typeof v === "string"))
          names.set(pair[0], pair[1]);
  } catch {}
  let pending: { root: Element; id: string; until: number } | undefined;
  function star(el: HTMLElement, id: string, label: string) {
    const active = saved.has(id);
    el.setAttribute("aria-pressed", String(active));
    el.title = (active ? "Убрать из избранного · " : "В избранное · ") + label;
    el.setAttribute("aria-label", el.title);
    el.dataset.bmf = id;
    const glyph = active ? "★" : "☆";
    if (el.textContent !== glyph) el.textContent = glyph;
  }
  function clean(list: Element) {
    const p = panels.get(list);
    p?.bar.remove();
    p?.body.remove();
    list.classList.remove("bmf-hidden");
    panels.delete(list);
  }
  function sync() {
    for (const list of panels.keys())
      if (!list.isConnected || !menuOf(list)) clean(list);
    const lists = new Set<Element>(
      document.querySelectorAll("[role=listbox].overscroll-contain"),
    );
    for (const b of document.querySelectorAll('button[id*="-opt-"]')) {
      if (b.parentElement?.classList.contains("overscroll-contain"))
        lists.add(b.parentElement);
    }
    for (const list of lists) {
      const m = menuOf(list);
      if (!m || m.modelIsLoading || !list.parentElement) {
        clean(list);
        continue;
      }
      const id = (item: Model) => JSON.stringify([m.providerId, item.value]);
      const rows = new Map<string, Model>();
      const models = new Map<string, Model>();
      m.navRows.forEach((row, i) => {
        if (row.kind === "model" && row.option) {
          rows.set(m.optionId(i), row.option);
          models.set(id(row.option), row.option);
        }
      });
      for (const model of m.moreModelOptions) models.set(id(model), model);
      let root = list.parentElement;
      for (
        let d = 0;
        d < 5 &&
        root.parentElement &&
        !root.matches("[role=dialog],[data-radix-popper-content-wrapper]");
        d++
      ) {
        if (
          root.querySelector(
            ":scope > [role=group]:has(>button[title][aria-pressed])",
          )
        )
          break;
        root = root.parentElement;
      }
      const group = root.querySelector(
        ":scope > [role=group]:has(>button[title][aria-pressed])",
      );
      const providers = buttons(group);
      const search = root.querySelector<HTMLInputElement>(
        "input[role=combobox]",
      );
      const query = search?.value.trim().toLowerCase() || "";
      if (
        pending &&
        pending.root === root &&
        split(pending.id)[0] === m.providerId
      ) {
        const item = models.get(pending.id);
        if (performance.now() > pending.until) pending = undefined;
        else if (item && !item.disabled && !m.selectionBlocked) {
          pending = undefined;
          queueMicrotask(() => {
            if (list.isConnected && menuOf(list)?.providerId === m.providerId)
              m.onModelSelect(item.value);
          });
        }
      }
      const favorites = [] as [string, Model, string, string][];
      for (const k of saved) {
        const [provider, value] = split(k);
        if (!value) continue;
        const btn = providers.get(provider);
        if (provider !== m.providerId && !btn) continue;
        const model = models.get(k);
        const label = model?.label || names.get(k) || value;
        const title =
          btn?.title.replace(/ \(current thread\)$/, "") ||
          m.providerLabel ||
          provider;
        if (
          query &&
          !(label + " " + title + " " + value).toLowerCase().includes(query)
        )
          continue;
        favorites.push([
          k,
          model ?? {
            label,
            value,
            disabled: provider === m.providerId && !query,
          },
          title,
          provider,
        ]);
      }
      let p = panels.get(list);
      if (!p || p.provider !== m.providerId || p.group !== group) {
        clean(list);
        const bar = make("button", "bmf-tab", "★"),
          body = make("div", "bmf-list");
        bar.setAttribute("aria-label", "Избранные");
        if (group) group.prepend(bar);
        else list.before(bar);
        list.before(body);
        p = {
          bar,
          body,
          group,
          only: !native.has(root) && favorites.length > 0,
          provider: m.providerId,
          signature: "",
        };
        panels.set(list, p);
        const panel = p;
        bar.onmousedown = (e) => e.preventDefault();
        bar.onclick = () => {
          pending = undefined;
          panel.only = !panel.only;
          if (panel.only) native.delete(root);
          else native.add(root);
          list.scrollTop = 0;
          sync();
        };
        body.onclick = (e) => {
          const k = (e.target as HTMLElement).dataset.pick;
          const current = menuOf(list);
          if (!k || !current || current.modelIsLoading || !saved.has(k)) return;
          const [provider, value] = split(k);
          if (provider !== current.providerId) {
            const tab = buttons(group).get(provider);
            if (tab && !tab.disabled) {
              pending = { root, id: k, until: performance.now() + 12000 };
              tab.click();
              sync();
            }
            return;
          }
          if (current.selectionBlocked) return;
          const item = [
            ...current.navRows.map((r) => r.option),
            ...current.moreModelOptions,
          ].find((v) => v && v.value === value);
          if (item && !item.disabled) current.onModelSelect(item.value);
        };
      }
      const { bar, body, only } = p;
      list.classList.toggle("bmf-hidden", only);
      body.hidden = !only;
      bar.setAttribute("aria-pressed", String(only));
      bar.title = failed ? "Не удалось сохранить выбор" : "Избранные";
      const sig = JSON.stringify([
        favorites,
        m.modelValue,
        m.isPreviewing,
        m.selectionBlocked,
        failed,
      ]);
      if (p.signature !== sig) {
        p.signature = sig;
        body.replaceChildren();
        if (!favorites.length)
          body.append("Выбери провайдера и нажми ☆ рядом с моделью.");
        for (const [k, item, title, provider] of favorites) {
          const line = make("div", ""),
            label = [item.label, item.routeProviderId]
              .filter(Boolean)
              .join(" · ");
          const pick = make(
            "button",
            "bmf-pick",
            (provider === m.providerId &&
            !m.isPreviewing &&
            item.value === m.modelValue
              ? "✓ "
              : "") + label,
          ) as HTMLButtonElement;
          pick.title = label;
          pick.disabled = !!(
            item.disabled ||
            (provider === m.providerId && m.selectionBlocked)
          );
          pick.dataset.pick = k;
          const mark = make("button", "bmf-star");
          star(mark, k, label);
          line.append(pick, make("span", "bmf-provider", title), mark);
          body.append(line);
        }
      }
      const decorate = (button: Element, model: Model) => {
        let mark = button.querySelector<HTMLElement>(":scope > .bmf-star");
        if (!mark) {
          mark = make("span", "bmf-star");
          mark.setAttribute("role", "button");
          mark.tabIndex = 0;
          button.append(mark);
        }
        star(mark, id(model), model.label);
        mark.dataset.label = model.label;
      };
      for (const [rowId, item] of rows) {
        const button = document.getElementById(rowId);
        if (button && list.contains(button)) decorate(button, item);
      }
      const more = list.querySelector(
        "button[aria-expanded=true][aria-controls]",
      );
      const popup = document.getElementById(
        more?.getAttribute("aria-controls") || "",
      );
      if (popup) {
        const buttons = popup.querySelectorAll(
          "button:has(>span.truncate[title])",
        );
        if (buttons.length === m.moreModelOptions.length)
          buttons.forEach((b, i) => decorate(b, m.moreModelOptions[i]));
      }
    }
  }
  function toggle(e: Event) {
    const el = (e.target as Element)?.closest?.<HTMLElement>(".bmf-star");
    if (!el?.dataset.bmf) {
      const tab = (e.target as Element)?.closest?.(
        "button[aria-pressed][title]:not(.bmf-tab)",
      );
      if (tab && (!pending || e.isTrusted))
        for (const [list, panel] of panels) {
          if (panel.group?.contains(tab) && list.parentElement) {
            pending = undefined;
            native.add(panel.group.parentElement!);
            panel.only = false;
            sync();
            break;
          }
        }
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const k = el.dataset.bmf;
    saved = load();
    if (saved.has(k)) saved.delete(k);
    else {
      saved.add(k);
      if (el.dataset.label) names.set(k, el.dataset.label);
    }
    if (!saved.size) for (const panel of panels.values()) panel.only = false;
    try {
      localStorage.setItem(key, JSON.stringify([...saved]));
      localStorage.setItem(
        key + ".names",
        JSON.stringify([...names].filter(([k]) => saved.has(k))),
      );
      failed = false;
    } catch {
      failed = true;
    }
    sync();
  }
  document.addEventListener("click", toggle, options);
  document.addEventListener(
    "input",
    (e) => {
      if ((e.target as Element)?.matches?.("input[role=combobox]"))
        queueMicrotask(sync);
    },
    options,
  );
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.isComposing || !(e.target instanceof HTMLElement)) return;
      if (e.target.matches(".bmf-star") && ["Enter", " "].includes(e.key))
        return toggle(e);
      if (!["ArrowUp", "ArrowDown", "Enter", "ArrowRight"].includes(e.key))
        return;
      const target = e.target;
      for (const [list, p] of panels) {
        if (
          !p.only ||
          !(
            (target.getAttribute("aria-controls") === list.id && !!list.id) ||
            p.body.contains(target)
          )
        )
          continue;
        if (target.matches(".bmf-star")) return;
        e.stopPropagation();
        e.preventDefault();
        const items = Array.from(
          p.body.querySelectorAll<HTMLButtonElement>(".bmf-pick:enabled"),
        );
        if (e.key === "Enter")
          (items.find((el) => el === target) ?? items[0])?.click();
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          const i = items.findIndex((el) => el === target);
          items[
            (i < 0
              ? e.key === "ArrowUp"
                ? items.length - 1
                : 0
              : i + (e.key === "ArrowUp" ? -1 : 1) + items.length) %
              items.length
          ]?.focus();
        }
      }
    },
    options,
  );
  window.addEventListener(
    "storage",
    (e) => {
      if (e.key === key) {
        saved = load();
        sync();
      }
    },
    options,
  );
  // Skip unrelated streaming chat updates when the picker is closed.
  const selector = 'button[id*="-opt-"],[role=listbox].overscroll-contain';
  const observer = new MutationObserver((records) => {
    if (
      panels.size ||
      records.some((r) =>
        Array.from(r.addedNodes).some(
          (n) =>
            n instanceof Element &&
            (n.matches(selector) || n.querySelector(selector)),
        ),
      )
    )
      sync();
  });
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["aria-expanded", "aria-selected", "disabled"],
  });
  sync();
  return () => {
    observer.disconnect();
    abort.abort();
    style.remove();
    for (const list of panels.keys()) clean(list);
    document.querySelectorAll(".bmf-star").forEach((el) => el.remove());
  };
}
