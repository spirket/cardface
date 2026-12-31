import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".xml": "application/xml",
};
export function serve(root = "site-dist") {
  return createServer(async (request, response) => {
    let path = decodeURIComponent(new URL(request.url!, "http://localhost").pathname);
    if (path.endsWith("/")) path += "index.html";
    try {
      const data = await readFile(join(root, normalize("/" + path)));
      response.setHeader("content-type", types[extname(path)] ?? "application/octet-stream");
      response.end(data);
    } catch {
      response.writeHead(404).end();
    }
  });
}
if (import.meta.main)
  serve().listen(4177, "127.0.0.1", () => console.log("Cardface at http://localhost:4177"));
