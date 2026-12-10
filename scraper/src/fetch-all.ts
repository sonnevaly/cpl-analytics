// Full download: every page of results → data/raw/page-N.json + data/raw/all-matches.json
import { writeFile, mkdir } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { DELAY_MS, fetchPage } from "./api.ts";
import type { RawMatch } from "./types.ts";

const RAW_DIR = "data/raw";

await mkdir(RAW_DIR, { recursive: true });

// Page 1 tells us how many pages exist, so we don't hard-code 45.
const first = await fetchPage(1);
const lastPage = first.matches.last_page;
console.log(`Total ${first.matches.total} matches across ${lastPage} pages`);

const allMatches = new Map<number, RawMatch>(); // keyed by match id → no duplicates

for (let page = 1; page <= lastPage; page++) {
  const data = page === 1 ? first : await fetchPage(page);

  // Save the page as-is, minus the `html` field (big and we never use it).
  await writeFile(`${RAW_DIR}/page-${page}.json`, JSON.stringify({ matches: data.matches }, null, 2));

  for (const match of data.matches.data) allMatches.set(match.id, match);
  console.log(`page ${page}/${lastPage}: ${data.matches.data.length} matches`);

  if (page < lastPage) await sleep(DELAY_MS);
}

// One combined file is handier than 45 separate ones.
await writeFile(`${RAW_DIR}/all-matches.json`, JSON.stringify([...allMatches.values()], null, 2));
console.log(`Done: ${allMatches.size} unique matches → ${RAW_DIR}/all-matches.json`);
