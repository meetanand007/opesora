import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import path from "node:path";

const distDirectory = path.resolve("dist");
const htmlPath = path.join(distDirectory, "index.html");

await access(htmlPath);
const html = await readFile(htmlPath, "utf8");

assert.match(html, /<div\s+id=["']root["']\s*>/i, "The app root element must exist.");
assert.match(html, /<title>Opesora[^<]*<\/title>/i, "The production page must use the Opesora title.");
assert.match(html, /name=["']description["']/i, "The production page must include a description meta tag.");

const assetPaths = [
  ...html.matchAll(/(?:src|href)=["'](\/assets\/[^"']+)["']/g),
].map((match) => match[1]);

assert.ok(assetPaths.some((asset) => asset.endsWith(".js")), "A bundled JavaScript entry must be referenced.");
assert.ok(assetPaths.some((asset) => asset.endsWith(".css")), "A bundled stylesheet must be referenced.");

for (const assetPath of assetPaths) {
  const resolvedPath = path.resolve(distDirectory, \`.\${assetPath}\`);
  assert.ok(resolvedPath.startsWith(\`\${distDirectory}\${path.sep}\`), \`Asset path must stay inside dist: \${assetPath}\`);
  await access(resolvedPath);
  const details = await stat(resolvedPath);
  assert.ok(details.isFile() && details.size > 0, \`Built asset must be a non-empty file: \${assetPath}\`);
}

console.log(\`Build smoke check passed: index.html and \${assetPaths.length} referenced assets are present.\`);
