// Every result of one season (?season=ID), grouped by week, newest first.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DataUnavailable } from "@/components/DataUnavailable";
import { ResultsList } from "@/components/ResultsList";
import { SeasonHero, SeasonHeroSkeleton } from "@/components/SeasonHero";
import { SeasonNotFound } from "@/components/SeasonNotFound";
import { getAllResults, isNotFound, resolveSeason } from "@/lib/api";

export const metadata: Metadata = {
  title: "Results | CPL Analytics",
};

export default function Page({ searchParams }: PageProps<"/results">) {
  return (
    <main id="main">
      <Suspense fallback={<SeasonHeroSkeleton />}>
        <ResultsView searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ResultsView({ searchParams }: { searchParams: PageProps<"/results">["searchParams"] }) {
  const { season: raw } = await searchParams;
  const retryHref = typeof raw === "string" ? `/results?season=${encodeURIComponent(raw)}` : "/results";

  let data;
  try {
    const { season, seasons } = await resolveSeason(raw);
    const matches = season ? await getAllResults(season.id) : [];
    data = { season, seasons, matches };
  } catch (err) {
    // The API answered 404: the season doesn't exist (any more). Not an outage.
    if (isNotFound(err)) return <SeasonNotFound />;
    console.error("Results page: API unavailable", err); // details go to the server log only
    return <DataUnavailable retryHref={retryHref} />;
  }
  const { season, seasons, matches } = data;
  if (!season) return <SeasonNotFound />;
  const status = matches.length === 1 ? "1 match played" : `${matches.length} matches played`;

  return (
    <>
      <SeasonHero season={season} seasons={seasons} status={status} action="/results" />
      <div data-season-content className="mx-auto max-w-3xl px-4 py-8">
        <p className="mb-8">
          <Link href={`/?season=${season.id}`} className="font-medium text-royal underline underline-offset-4">
            {season.name} table
          </Link>
        </p>
        <ResultsList matches={matches} />
      </div>
    </>
  );
}
