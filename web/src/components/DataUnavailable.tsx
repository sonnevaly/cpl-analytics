import Link from "next/link";

/**
 * Shown when the API can't be reached. Rendered on the server, so it appears in the
 * HTML itself: it works without JavaScript and never gets stuck on "Loading…".
 */
export function DataUnavailable({ retryHref }: { retryHref: string }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-display text-4xl font-bold">The stats can’t load right now</h1>
      <p className="mt-4 text-lg">The data service isn’t responding. Try again in a minute.</p>
      <p className="mt-8">
        <Link
          href={retryHref}
          prefetch={false}
          className="inline-block rounded-sm bg-royal px-5 py-2.5 font-medium text-white hover:bg-royal-deep"
        >
          Try again
        </Link>
      </p>
    </div>
  );
}
