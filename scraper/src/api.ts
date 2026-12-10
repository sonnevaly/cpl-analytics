import { setTimeout as sleep } from "node:timers/promises";
import type { ResultsPage } from "./types.ts";

const BASE = "https://www.cpl-cambodia.com/ajax-get-results";
export const DELAY_MS = 500; // pause between requests so we don't hammer their server
const MAX_RETRIES = 3;

/** Fetch one page of results. Retries up to 3 times, waiting longer each time. */
export async function fetchPage(page: number): Promise<ResultsPage> {
  const url = `${BASE}?season_id=&club_id=&page=${page}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          // Without this header the site returns an HTML error page instead of JSON.
          "X-Requested-With": "XMLHttpRequest",
          Accept: "application/json",
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as ResultsPage;
    } catch (err) {
      if (attempt >= MAX_RETRIES) throw new Error(`Page ${page} failed after ${attempt} tries: ${err}`);
      console.warn(`  page ${page} attempt ${attempt} failed (${err}), retrying...`);
      await sleep(DELAY_MS * attempt * 2);
    }
  }
}
