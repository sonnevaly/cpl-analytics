import Link from "next/link";

// For URLs that don't exist at all, e.g. /nope (real 404 status).
export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-display text-4xl font-bold">Page not found</h1>
      <p className="mt-4 text-lg">There’s nothing at this address.</p>
      <p className="mt-8">
        <Link href="/" className="font-medium text-royal underline underline-offset-4">
          Go to the current table
        </Link>
      </p>
    </main>
  );
}
