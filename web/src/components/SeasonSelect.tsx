"use client";
// Client Component: reacts to the user picking a season, in the browser.
import { useRouter } from "next/navigation";
import { useId, useTransition } from "react";
import type { Season } from "@/lib/api";

interface Props {
  groups: Array<[competition: string, seasons: Season[]]>;
  currentId: number;
  /** The page to load, e.g. "/" or "/results". */
  action: string;
}

/**
 * Season dropdown that switches the page as soon as a season is picked.
 * useTransition gives us `isPending` while the new season loads, so we can show it.
 */
export function SeasonSelect({ groups, currentId, action }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const hintId = useId();

  return (
    <>
      <select
        name="season"
        defaultValue={currentId}
        aria-describedby={hintId}
        aria-busy={isPending}
        onChange={(e) => {
          const url = `${action}?season=${encodeURIComponent(e.currentTarget.value)}`;
          // Client-side navigation: only the changed part of the page is fetched.
          // scroll: false keeps the page where it is instead of jumping to the top.
          startTransition(() => router.push(url, { scroll: false }));
        }}
        className="w-full rounded-sm border border-white/40 bg-royal-deep px-2 py-2 text-base text-white"
      >
        {groups.length === 1
          ? // One competition (CPL only): no group headings, and "2025/26" instead of the full name.
            groups[0]![1].map((s) => (
              <option key={s.id} value={s.id}>
                {s.name.replace(groups[0]![0], "").trim() || s.name}
              </option>
            ))
          : groups.map(([competition, list]) => (
              <optgroup key={competition} label={competition}>
                {list.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            ))}
      </select>
      {/* Screen readers hear this before choosing (WCAG 3.2.2: warn before a change of context). */}
      <span id={hintId} className="sr-only">
        The page updates as soon as you pick a season.
      </span>
      {/* Announced politely when loading starts; visible as a small status line. */}
      <span role="status" className="min-h-5 text-sm text-white/85">
        {isPending ? "Loading…" : ""}
      </span>
      {/* Dim the old content while the new season loads. */}
      {isPending ? <style>{`[data-season-content]{opacity:.45;transition:opacity .15s}`}</style> : null}
    </>
  );
}
