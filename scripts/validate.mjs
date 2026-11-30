// Run before committing edits to data/deals.json:  node scripts/validate.mjs
import { readFile } from "node:fs/promises";
const deals = JSON.parse(await readFile("data/deals.json", "utf8"));
const required = ["id","date","buyer","acq","target","sector","type","status","title","summary","source","url","close"];
const problems = [];
const ids = new Set();
deals.forEach((d, i) => {
  for (const k of required) if (d[k] == null || d[k] === "") problems.push(`#${i} (${d.id || "no id"}): missing "${k}"`);
  if (ids.has(d.id)) problems.push(`#${i}: duplicate id "${d.id}"`);
  ids.add(d.id);
  if (d.date && !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) problems.push(`${d.id}: date must be YYYY-MM-DD`);
  if (d.value != null && typeof d.value !== "number") problems.push(`${d.id}: value must be a number in $ millions, or null`);
  if (d.url && !/^https?:\/\//.test(d.url)) problems.push(`${d.id}: url must start with http(s)://`);
  if (!Array.isArray(d.tags)) problems.push(`${d.id}: tags must be an array`);
});
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`OK: ${deals.length} deals`);
