import { writeFile, mkdir } from "node:fs/promises";

const BASE = "https://www.cpl-cambodia.com/ajax-get-results";

async function fetchPage(page: number) {
  const url = `${BASE}?season_id=&club_id=&page=${page}`;
  const res = await fetch(url, {
    headers: {
      "X-Requested-With": "XMLHttpRequest",
      Accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`Page ${page} failed: ${res.status}`);
  return res.json();
}

const data = await fetchPage(1);
await mkdir("data/raw", { recursive: true });
await writeFile("data/raw/page-1.json", JSON.stringify(data, null, 2));

const m = data.matches;
console.log(`Saved page 1: ${m.data.length} matches | total ${m.total} | ${m.last_page} pages`);