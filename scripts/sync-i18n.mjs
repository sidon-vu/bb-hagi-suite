// Chép kit/i18n.ts vào plugins/<id>/i18n.ts của mọi plugin.
// Chạy: node scripts/sync-i18n.mjs          (ghi)
//       node scripts/sync-i18n.mjs --check  (chỉ so, lệch thì thoát mã 1)
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(join(root, "kit", "i18n.ts"), "utf8");
const check = process.argv.includes("--check");
let stale = 0;

for (const id of readdirSync(join(root, "plugins"))) {
  if (!existsSync(join(root, "plugins", id, "package.json"))) continue;
  const target = join(root, "plugins", id, "i18n.ts");
  const same = existsSync(target) && readFileSync(target, "utf8") === source;
  if (same) continue;
  stale++;
  if (check) console.log(`lệch: plugins/${id}/i18n.ts`);
  else {
    writeFileSync(target, source);
    console.log(`đã chép: plugins/${id}/i18n.ts`);
  }
}
if (check && stale) process.exit(1);
console.log(stale ? `${stale} file ${check ? "lệch" : "đã chép"}` : "i18n.ts khớp ở mọi plugin");
