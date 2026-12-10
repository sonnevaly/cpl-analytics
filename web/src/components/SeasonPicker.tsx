import type { Season } from "@/lib/api";

interface Props {
  seasons: Season[];
  currentId: number;
  /** The page the form goes to, e.g. "/" or "/results". */
  action: string;
}

/**
 * A plain HTML form: choosing a season and pressing "Show" loads ?season=ID.
 * Works without any JavaScript.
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
    <form action={action} method="get" className="flex w-full items-end gap-2 sm:w-auto">
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-white/80">
        Season
        <select
          name="season"
          defaultValue={currentId}
          className="w-full rounded-sm border border-white/40 bg-royal-deep px-2 py-2 text-base text-white"
        >
          {[...groups].map(([competition, list]) => (
            <optgroup key={competition} label={competition}>
              {list.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="rounded-sm bg-white px-4 py-2 font-medium text-royal hover:bg-mist"
      >
        Show
      </button>
    </form>
  );
}
