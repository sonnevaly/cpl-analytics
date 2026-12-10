import Link from "next/link";

/**
 * Shown for ?season= values that don't exist. Rendered on the server (inside the
 * streamed part of the page), so it shows up without waiting for JavaScript.
 */
export function SeasonNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      {/* Tell search engines not to index this page. */}
      <meta name="robots" content="noindex" />
      <h1 className="font-display text-4xl font-bold">Season not found</h1>
      <p className="mt-4 text-lg">There’s no season with that number. Pick one from the season list instead.</p>
      <p className="mt-8">
        <Link href="/" className="font-medium text-royal underline underline-offset-4">
          Go to the current table
        </Link>
      </p>
    </div>
  );
}
