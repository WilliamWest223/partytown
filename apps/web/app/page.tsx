import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center bg-background px-6 py-24">
      <div className="max-w-md text-center">
        <p className="mb-4 text-xs font-bold uppercase tracking-widest text-text-muted">
          Your campus social scene
        </p>
        <h1 className="text-6xl font-black tracking-tighter text-text">
          PARTY<span className="text-accent">TOWN</span>
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-text-muted">
          Bars, frats, and campus venues — all in one live feed.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/login"
            className="inline-flex w-full items-center justify-center rounded-lg bg-accent px-8 py-3 text-sm font-bold text-white transition hover:bg-accent-hover sm:w-auto"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="inline-flex w-full items-center justify-center rounded-lg border border-border bg-surface px-8 py-3 text-sm font-bold text-text transition hover:bg-surface-2 sm:w-auto"
          >
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
}
