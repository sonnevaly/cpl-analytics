import type { MatchResult } from "@/lib/api";
import { formatKickOff, formatMatchDate } from "@/lib/format";
import { TeamName } from "./TeamName";

/**
 * Group matches by week number, newest week first.
 * A Map (not "consecutive matches") because rescheduled games are played weeks later:
 * in date order, one week's matches can be split into separate blocks
 * (e.g. League 2 2022: a week-14 match played two months after the rest).
 * Within a week the API's newest-first order is kept.
 */
function byWeek(matches: MatchResult[]): Array<{ week: number; matches: MatchResult[] }> {
  const groups = new Map<number, MatchResult[]>();
  for (const m of matches) {
    const list = groups.get(m.week) ?? [];
    list.push(m);
    groups.set(m.week, list);
  }
  return [...groups]
    .sort(([a], [b]) => b - a)
    .map(([week, list]) => ({ week, matches: list }));
}

function MatchRow({ m, compact }: { m: MatchResult; compact: boolean }) {
  const kickOff = formatKickOff(m.kickOff);
  const hasScore = m.homeGoals !== null && m.awayGoals !== null;
  return (
    <li className="border-b border-rule py-3">
      <p className="mb-1.5 text-sm text-slate">
        <time dateTime={m.date}>{formatMatchDate(m.date)}</time>
        {kickOff ? `, ${kickOff}` : ""} at {m.venue}
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <TeamName name={m.home.name} nameKm={m.home.nameKm} shortName={m.home.shortName} logoUrl={m.home.logoUrl} reverse compact={compact} />
        <div className="text-center">
          <span className="block font-display text-3xl leading-none font-bold tabular">
            {hasScore ? (
              <>
                {m.homeGoals}
                <span className="px-1 text-slate" aria-label="to">
                  –
                </span>
                {m.awayGoals}
              </>
            ) : (
              "v"
            )}
          </span>
          {m.homeHalfTime !== null && m.awayHalfTime !== null ? (
            <span className="block pt-1 text-xs text-slate tabular">
              <abbr title="Half time" className="no-underline">HT</abbr> {m.homeHalfTime}–{m.awayHalfTime}
            </span>
          ) : null}
        </div>
        <TeamName name={m.away.name} nameKm={m.away.nameKm} shortName={m.away.shortName} logoUrl={m.away.logoUrl} compact={compact} />
      </div>
    </li>
  );
}

interface Props {
  matches: MatchResult[];
  /** Heading level for the week titles (h2 on the results page, h3 inside a section). */
  headingLevel?: "h2" | "h3";
  /** Short club codes only (for the narrow sidebar). */
  compact?: boolean;
}

export function ResultsList({ matches, headingLevel = "h2", compact = false }: Props) {
  if (matches.length === 0) {
    return <p className="py-8 text-slate">No results yet for this season.</p>;
  }
  const Heading = headingLevel;
  return (
    <div className="space-y-8">
      {byWeek(matches).map((g) => (
        <section key={g.week} aria-labelledby={`week-${g.week}`}>
          <Heading id={`week-${g.week}`} className="border-b-2 border-ink pb-1 font-display text-2xl font-semibold">
            Week {g.week}
          </Heading>
          <ul>
            {g.matches.map((m) => (
              <MatchRow key={m.id} m={m} compact={compact} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
