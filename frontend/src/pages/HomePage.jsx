import { BookOpen, CheckCircle2 } from 'lucide-react';

function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>Phase 1 Setup Active</span>
        </div>

        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-white">
            <BookOpen className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            ReverseDocs
          </h1>
        </div>

        <p className="text-sm leading-relaxed text-slate-600">
          ReverseDocs is running. This placeholder confirms that the React, Vite,
          Tailwind CSS, and React Router frontend foundation is configured and
          ready for upcoming phases.
        </p>
      </div>
    </main>
  );
}

export default HomePage;
