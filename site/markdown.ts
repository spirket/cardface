// Only the Markdown that the two READMEs use.
const escape = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function inline(text: string): string {
  const code: string[] = [];
  return escape(text)
    .replace(/`([^`]+)`/g, (_, value) => `\u0001${code.push(value) - 1}\u0001`)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\u0001(\d+)\u0001/g, (_, i) => `<code dir="ltr">${code[+i]}</code>`);
}

// The headings of both languages come in this order, and get the same addresses.
const ids = [
  "installation",
  "react",
  "vue",
  "javascript",
  "banks",
  "saved-cards",
  "languages",
  "your-own-card",
  "number-formats",
  "checking-a-number",
  "options",
  "styling",
  "server-rendering",
  "security",
  "networks",
  "sources",
];

export function markdown(source: string) {
  const blocks: { language: string; html: string }[] = [];
  const headings: { id: string; text: string }[] = [];
  const parts: string[] = [];
  // The badges, the picture and the links at the top are for GitHub.
  const text = source.replace(/^<\/?div.*>$/gm, "").replace(/^\[(!\[|[^\]]+\]\([^)]+\) · ).*$/gm, "");
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (!line.trim()) continue;
    const take = (start: string) => {
      const rows: string[] = [];
      while (lines[i]?.startsWith(start)) rows.push(lines[i++]!);
      i--;
      return rows;
    };
    if (line.startsWith("```")) {
      const code: string[] = [];
      while (!lines[++i]!.startsWith("```")) code.push(lines[i]!);
      const html = escape(code.join("\n"));
      blocks.push({ language: line.slice(3), html });
      parts.push(`<pre dir="ltr" tabindex="0">${html}</pre>`);
    } else if (line.startsWith("## ")) {
      const id = ids[headings.length];
      if (!id) throw new Error("Give this heading an address in site/markdown.ts: " + line);
      headings.push({ id, text: line.slice(3) });
      parts.push(`<h2 id="${id}">${inline(line.slice(3))}</h2>`);
    } else if (line.startsWith("# ")) parts.push("<h1>Cardface</h1>");
    else if (line.startsWith("- "))
      parts.push(
        `<ul>${take("- ")
          .map((row) => `<li>${inline(row.slice(2))}</li>`)
          .join("")}</ul>`,
      );
    else if (line.startsWith("|")) {
      const [head, , ...rows] = take("|").map((row) =>
        row
          .split("|")
          .slice(1, -1)
          .map((cell) => inline(cell.trim())),
      );
      parts.push(
        `<div class="table"><table><tr>${head!.map((cell) => `<th>${cell}</th>`).join("")}</tr>${rows
          .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
          .join("")}</table></div>`,
      );
    } else parts.push(`<p>${inline(line)}</p>`);
  }
  if (headings.length !== ids.length) throw new Error("A README is missing a heading.");
  return { html: parts.join("\n"), headings, blocks };
}
