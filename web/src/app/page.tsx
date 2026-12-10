// Home: league table + the latest week's results for one season (?season=ID).
import Link from "next/link";
import { Suspense } from "react";
import { DataUnavailable } from "@/components/DataUnavailable";
import { ResultsList } from "@/components/ResultsList";
import { SeasonHero, SeasonHeroSkeleton } from "@/components/SeasonHero";
import { SeasonNotFound } from "@/components/SeasonNotFound";
import { StandingsTable } from "@/components/StandingsTable";
import { getResults, getStandings, isNotFound, resolveSeason } from "@/lib/api";

// The page itself renders instantly; the part that depends on ?season= streams in
// inside <Suspense> (required by Cache Components for URL-dependent content).
export default function Page({ searchParams }: PageProps<"/">) {
  return (
    <main id="main">
      <Suspense fallback={<SeasonHeroSkeleton />}>
        <TableView searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function TableView({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const { season: raw } = await searchParams;
  const retryHref = typeof raw === "string" ? `/?season=${encodeURIComponent(raw)}` : "/";

  let data;
  try {
    const { season, seasons } = await resolveSeason(raw);
    // Run both API calls at the same time instead of one after the other.
    const [rows, recent] = season
      ? await Promise.all([getStandings(season.id), getResults(season.id, 20)])
      : [[], []];
    data = { season, seasons, rows, recent };
  } catch (err) {
    // The API answered 404: the season doesn't exist (any more). Not an outage.
    if (isNotFound(err)) return <SeasonNotFound />;
    console.error("Table page: API unavailable", err); // details go to the server log only
    return <DataUnavailable retryHref={retryHref} />;
  }
  const { season, seasons, rows, recent } = data;
  if (!season) return <SeasonNotFound />;

  // The highest week number, not the week of the newest match:
  // a rescheduled game from an old week can be the most recent one played.
  const latestWeek = recent.length > 0 ? Math.max(...recent.map((m) => m.week)) : undefined;
  const latestMatches = recent.filter((m) => m.week === latestWeek);
  const newestOfCompetition = seasons.find((s) => s.competitionId === season.competitionId);
  const status =
    rows.length === 0
      ? "No matches played yet"
      : newestOfCompetition?.id === season.id
        ? `Table after week ${latestWeek}`
        : "Final table";

  return (
    <>
      <SeasonHero season={season} seasons={seasons} status={status} action="/" />
      <div data-season-content className="mx-auto grid max-w-6xl gap-12 px-4 py-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-label="League table">
          <StandingsTable rows={rows} competitionId={season.competitionId} caption={`${season.name} table`} />
        </section>
        <section aria-labelledby="latest-heading">
          <h2 id="latest-heading" className="mb-4 text-lg font-medium text-slate">
            Latest results
          </h2>
          <ResultsList matches={latestMatches} headingLevel="h3" compact />
          <p className="mt-6">
            <Link href={`/results?season=${season.id}`} className="font-medium text-royal underline underline-offset-4">
              All {season.name} results
            </Link>
          </p>
        </section>
      </div>
    </>
  );
}
