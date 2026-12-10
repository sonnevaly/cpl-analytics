import type { Season } from "@/lib/api";
import { SeasonPicker } from "./SeasonPicker";

interface Props {
  season: Season;
  seasons: Season[];
  status: string;
  action: string;
}

/** The blue band under the header: season name, where it stands, and the season picker. */
export function SeasonHero({ season, seasons, status, action }: Props) {
  return (
    <div className="bg-royal text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-4 pt-6 pb-8">
        <div>
          <h1 className="font-display text-4xl leading-none font-bold text-balance sm:text-6xl">{season.name}</h1>
          <p className="mt-3 text-lg text-white/85">{status}</p>
        </div>
        {/* Only show the picker when there is something to choose from (see SHOW_PAST_SEASONS). */}
        {seasons.length > 1 ? <SeasonPicker seasons={seasons} currentId={season.id} action={action} /> : null}
      </div>
    </div>
  );
}

/** Same band while the data loads, so the page doesn't jump. */
export function SeasonHeroSkeleton() {
  return (
    <div className="bg-royal text-white">
      <div className="mx-auto max-w-6xl px-4 pt-6 pb-8">
        <div className="h-10 w-2/3 max-w-xl rounded-sm bg-white/15 sm:h-14" />
        <p className="mt-3 text-lg text-white/85">Loading…</p>
      </div>
    </div>
  );
}
