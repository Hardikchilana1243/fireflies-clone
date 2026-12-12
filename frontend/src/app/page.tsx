import { APP_NAME, APP_TAGLINE, CURRENT_PHASE } from "@/lib/constants";

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
          {CURRENT_PHASE}
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          {APP_NAME}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{APP_TAGLINE}</p>
        <div className="mt-6 rounded-lg bg-slate-50 p-4 text-xs text-slate-600">
          Frontend initialization verified with Next.js App Router, TypeScript,
          and Tailwind CSS.
        </div>
      </div>
    </main>
  );
}
