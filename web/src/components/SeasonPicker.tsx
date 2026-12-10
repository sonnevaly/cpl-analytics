import type { Season } from "@/lib/api";
import { SeasonSelect } from "./SeasonSelect";

interface Props {
  seasons: Season[];
  currentId: number;
  /** The page the form goes to, e.g. "/" or "/results". */
  action: string;
}

/**
 * Season picker. With JavaScript, picking a season switches the page right away
 * (SeasonSelect). Without JavaScript it's a plain form with a "Show" button.
 */
export function SeasonPicker({ seasons, currentId, action }: Props) {
  // Group seasons under their competition (<optgroup>), keeping newest-first order.
  const groups = new Map<string, Season[]>();
  for (const s of seasons) {
    const list = groups.get(s.competitionName) ?? [];
    list.push(s);
    groups.set(s.competitionName, list);
  }

  return (
    <form action={action} method="get" className="flex w-full items-start gap-2 sm:w-80">
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-white/80">
        Season
        {/* key: re-create the select when the season changes (e.g. browser Back), so it always shows the page's season */}
        <SeasonSelect key={currentId} groups={[...groups]} currentId={currentId} action={action} />
      </label>
      {/* Only shown when JavaScript is off; otherwise the select switches by itself. */}
      <noscript>
        <button type="submit" className="mt-6 rounded-sm bg-white px-4 py-2 font-medium text-royal hover:bg-mist">
          Show
        </button>
      </noscript>
    </form>
  );
}
