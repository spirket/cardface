import { build } from "esbuild";
import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const check = (name: string, bytes: number, limit: number) => {
  console.log(name, bytes, "bytes after gzip, of", limit);
  if (bytes > limit) throw new Error(name + " is over its limit.");
};
for (const [file, limit] of [
  ["index.js", 17200],
  ["react.js", 20000],
  ["vue.js", 20000],
  ["style.css", 2500],
] as const) {
  const { outputFiles } = await build({
    entryPoints: ["dist/" + file],
    bundle: true,
    splitting: !file.endsWith("css"),
    outdir: "out",
    external: ["react", "vue"],
    minify: true,
    format: "esm",
    write: false,
  });
  // The banks are other files, which load when a card needs them.
  const parts = outputFiles.filter((part) => !part.path.includes("chunk-") || part.text.length > 0);
  const entry = parts.find((part) => part.path.endsWith("/" + file))!;
  const shared = [...entry.text.matchAll(/from"\.\/(chunk-[^"]+)"|import"\.\/(chunk-[^"]+)"/g)].map(
    (m) => m[1] ?? m[2],
  );
  const text =
    entry.text +
    parts
      .filter((part) => shared.some((name) => part.path.endsWith(name!)))
      .map((part) => part.text)
      .join("");
  check(file, gzipSync(text).length, limit);
}
for (const file of readdirSync("dist/banks/world"))
  if (file.endsWith(".js")) {
    const bytes = gzipSync(readFileSync("dist/banks/world/" + file)).length;
    if (bytes > 55000) check(file, bytes, 55000);
  }

// The types say what the tables are, and don't repeat what is in them.
let types = 0;
for (const file of readdirSync("dist", { recursive: true, encoding: "utf8" }))
  if (file.endsWith(".d.ts")) types += readFileSync("dist/" + file).length;
console.log("types", types, "bytes, of", 100000);
if (types > 100000) throw new Error("The types are over their limit.");
