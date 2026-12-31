import { $ } from "./page.js";

// The list of sections shows where the reader is.
const headings = [...document.querySelectorAll<HTMLElement>("article h2")];
const nav = $(".manual nav");
let last = "";
function follow() {
  const bottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const now = bottom
    ? headings.at(-1)
    : headings.filter((heading) => heading.getBoundingClientRect().top < 140).at(-1);
  const id = now?.id ?? "";
  if (id === last) return;
  last = id;
  for (const link of nav.querySelectorAll("a")) {
    const current = link.hash === "#" + id;
    if (!current) link.removeAttribute("aria-current");
    else {
      link.setAttribute("aria-current", "true");
      const top = link.offsetTop - nav.clientHeight / 2;
      nav.scrollTo({ top });
    }
  }
}
addEventListener("scroll", follow, { passive: true });
follow();

const contents = $<HTMLDetailsElement>(".contents");
contents.addEventListener("click", (event) => {
  if (event.target instanceof HTMLAnchorElement) contents.open = false;
});
