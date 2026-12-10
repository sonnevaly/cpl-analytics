import { writeFile, mkdir } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

const BASE = "https://www.cpl-cambodia.com/ajax-get-results";
const RAW_DIR = "data/raw";
const DELAY_MS = 500; // pause between requests so we don't hammer their server
const MAX_RETRIES = 3;

// Only the paginator fields we actually use. Matches stay untyped for now;
// we'll give them a proper type in step 2 when we map them to tables.
interface ResultsPage {
  matches: {
    current_page: number;
    last_page: number;
    total: number;
    data: Array<{ id: number }>;
  };
}

async function fetchPage(page: number): Promise<ResultsPage> {
  const url = `${BASE}?season_id=&club_id=&page=${page}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "X-Requested-With": "XMLHttpRequest",
          Accept: "application/json",
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as ResultsPage;
    } catch (err) {
      if (attempt >= MAX_RETRIES) throw new Error(`Page ${page} failed after ${attempt} tries: ${err}`);
      console.warn(`  page ${page} attempt ${attempt} failed (${err}), retrying...`);
      await sleep(DELAY_MS * attempt * 2); // wait a bit longer each retry
    }
  }
}

await mkdir(RAW_DIR, { recursive: true });

// Page 1 tells us how many pages exist, so we don't hard-code 45.
const first = await fetchPage(1);
const lastPage = first.matches.last_page;
console.log(`Total ${first.matches.total} matches across ${lastPage} pages`);

const allMatches = new Map<number, unknown>(); // keyed by match id → no duplicates

for (let page = 1; page <= lastPage; page++) {
  const data = page === 1 ? first : await fetchPage(page);

  // Save the page as-is, minus the `html` field (big and we never use it).
  await writeFile(`${RAW_DIR}/page-${page}.json`, JSON.stringify({ matches: data.matches }, null, 2));

  for (const match of data.matches.data) allMatches.set(match.id, match);
  console.log(`page ${page}/${lastPage}: ${data.matches.data.length} matches`);

  if (page < lastPage) await sleep(DELAY_MS);
}

// One combined file is handier for step 2 than 45 separate ones.
await writeFile(`${RAW_DIR}/all-matches.json`, JSON.stringify([...allMatches.values()], null, 2));
console.log(`Done: ${allMatches.size} unique matches → ${RAW_DIR}/all-matches.json`);
