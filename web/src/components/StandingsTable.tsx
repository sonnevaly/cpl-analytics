import { Fragment } from "react";
import { CPL_COMPETITION_ID, type StandingRow } from "@/lib/api";
import { formatGoalDiff } from "@/lib/format";
import { TeamName } from "./TeamName";

interface Props {
  rows: StandingRow[];
  competitionId: number;
  caption: string;
}

/**
 * Where to draw the split line, and what to say about it.
 * - Season already split: after the last team of the top group.
 * - CPL season not split yet (11 teams, like 2024/25 and 2025/26): after 6th, as a preview.
 */
function splitLine(rows: StandingRow[], competitionId: number): { after: number; label: string; projected: boolean } | null {
  const topGroup = rows.filter((r) => r.splitGroup === 1);
  if (topGroup.length > 0) {
    return {
      after: topGroup.length,
      label: `The top ${topGroup.length} split off to play for the title`,
      projected: false,
    };
  }
  if (competitionId === CPL_COMPETITION_ID && rows.length === 11) {
    return { after: 6, label: "The top 6 at the split will play for the title", projected: true };
  }
  return null;
}

// w-[1%] + nowrap: number columns shrink to fit, so the club column gets the rest.
const num = "w-[1%] whitespace-nowrap px-2 py-3 text-right tabular md:px-3";
const wide = "hidden md:table-cell";

export function StandingsTable({ rows, competitionId, caption }: Props) {
  if (rows.length === 0) {
    return <p className="py-8 text-slate">No matches have been played in this season yet.</p>;
  }

  const split = splitLine(rows, competitionId);

  return (
    <table className="w-full border-collapse text-[0.95rem]">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b-2 border-ink text-left text-sm text-slate">
          <th scope="col" className="w-10 py-2 pr-2 font-medium">
            <abbr title="Position" className="no-underline">Pos</abbr>
          </th>
          <th scope="col" className="py-2 pr-2 font-medium">Club</th>
          <th scope="col" className={`${num} py-2 font-medium`}><abbr title="Played" className="no-underline">P</abbr></th>
          <th scope="col" className={`${num} ${wide} py-2 font-medium`}><abbr title="Won" className="no-underline">W</abbr></th>
          <th scope="col" className={`${num} ${wide} py-2 font-medium`}><abbr title="Drawn" className="no-underline">D</abbr></th>
          <th scope="col" className={`${num} ${wide} py-2 font-medium`}><abbr title="Lost" className="no-underline">L</abbr></th>
          <th scope="col" className={`${num} ${wide} py-2 font-medium`}><abbr title="Goals for" className="no-underline">GF</abbr></th>
          <th scope="col" className={`${num} ${wide} py-2 font-medium`}><abbr title="Goals against" className="no-underline">GA</abbr></th>
          <th scope="col" className={`${num} py-2 font-medium`}><abbr title="Goal difference" className="no-underline">GD</abbr></th>
          <th scope="col" className={`${num} py-2 pr-0 font-medium text-ink`}><abbr title="Points" className="no-underline">Pts</abbr></th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <Fragment key={r.seasonClubId}>
            <tr className="border-b border-rule">
              <td className="py-2 pr-2 font-display text-2xl leading-none font-semibold text-royal tabular">
                {r.position}
              </td>
              <td className="w-full max-w-0 py-2 pr-2">
                <TeamName name={r.teamName} nameKm={r.nameKm} shortName={r.shortName} logoUrl={r.logoUrl} showKhmer />
              </td>
              <td className={num}>{r.played}</td>
              <td className={`${num} ${wide}`}>{r.won}</td>
              <td className={`${num} ${wide}`}>{r.drawn}</td>
              <td className={`${num} ${wide}`}>{r.lost}</td>
              <td className={`${num} ${wide}`}>{r.goalsFor}</td>
              <td className={`${num} ${wide}`}>{r.goalsAgainst}</td>
              <td className={`${num} text-slate`}>{formatGoalDiff(r.goalDiff)}</td>
              <td className={`${num} pr-0 font-display text-2xl leading-none font-bold`}>{r.points}</td>
            </tr>
            {split && r.position === split.after ? (
              <tr>
                <td colSpan={10} className="p-0">
                  <div
                    className={`flex items-center justify-end border-t-2 ${
                      split.projected ? "border-dashed" : "border-solid"
                    } border-flag-red pt-1 pb-2 text-sm text-flag-red`}
                  >
                    {split.label}
                  </div>
                </td>
              </tr>
            ) : null}
          </Fragment>
        ))}
      </tbody>
    </table>
  );
}
