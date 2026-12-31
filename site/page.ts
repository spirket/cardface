// What the pages share: boxes of code, and the dialog with a large card.
import { createCard, type CardOptions } from "../dist/index.js";
import { words } from "./words.js";

export const lang = document.documentElement.lang === "fa" ? "fa" : "en";
export const say = words[lang];
export const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

const regions = new Intl.DisplayNames([lang], { type: "region" });
export const place = (code: string, names = regions) => {
  try {
    return names.of(code) ?? code;
  } catch {
    return code;
  }
};

for (const box of document.querySelectorAll<HTMLElement>(".code")) {
  const tabs = [...box.querySelectorAll<HTMLButtonElement>(".tabs button")];
  const blocks = [...box.querySelectorAll("pre")];
  tabs.forEach(
    (tab, i) =>
      (tab.onclick = () => {
        tabs.forEach((other) => other.setAttribute("aria-pressed", String(other === tab)));
        blocks.forEach((block, j) => (block.hidden = i !== j));
      }),
  );
  const copy = box.querySelector<HTMLButtonElement>(".copy")!;
  copy.onclick = async () => {
    await navigator.clipboard.writeText(blocks.find((block) => !block.hidden)!.textContent!);
    copy.textContent = say.copied;
    setTimeout(() => (copy.textContent = say.copy), 1600);
  };
}

/** Opens a card large, with its name, a line about it, and the code that makes it. */
export function enlarge(options: CardOptions, name: string, about: (string | Node)[], code: string) {
  const dialog = $<HTMLDialogElement>("#bank");
  $("#large").replaceChildren();
  const card = createCard("#large", { cvc: "123", ...options });
  const turn = $("#turn");
  const turned = () => card.element.hasAttribute("data-flipped");
  // A card with its code on the front has no back.
  card.update({ focused: "cvc" });
  turn.hidden = !turned();
  card.update({ focused: null });
  turn.onclick = () => card.update({ focused: turned() ? null : "cvc" });
  $("#bank-name").textContent = name;
  $("#bank-about").replaceChildren(...about);
  $("#bank pre").textContent = code;
  $("#close").onclick = () => dialog.close();
  dialog.onclick = (event) => event.target === dialog && dialog.close();
  dialog.showModal();
}
