"use client"; // Error boundaries must be Client Components

// Shown when loading data fails, e.g. the API or the database is down.
// The technical error is NOT shown to visitors (it could reveal internal details);
// it's in the server log instead.
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-display text-4xl font-bold">The stats can’t load right now</h1>
      <p className="mt-4 text-lg">The data service isn’t responding. Try again in a minute.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-8 rounded-sm bg-royal px-5 py-2.5 font-medium text-white hover:bg-royal-deep"
      >
        Try again
      </button>
    </main>
  );
}
