// app/page.tsx — Landing page
import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-accent opacity-5 blur-3xl pointer-events-none" />
      <div className="absolute top-1/4 right-1/4 w-[300px] h-[300px] rounded-full bg-blue-600 opacity-5 blur-3xl pointer-events-none" />

      <div className="relative z-10 text-center max-w-3xl mx-auto animate-fade-in">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-surface text-text-dim text-xs font-mono mb-8">
          <span className="w-2 h-2 rounded-full bg-accent animate-pulse2" />
          Powered by Gemini 2.0 Flash + Supabase
        </div>

        {/* Title */}
        <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight tracking-tight">
          <span className="text-text">Code</span>
          <span className="text-accent-light">Mind</span>
        </h1>

        <p className="text-text-dim text-lg md:text-xl mb-12 max-w-xl mx-auto leading-relaxed">
          Your AI-powered code assistant. Review code, debug errors, understand concepts — all in one place.
        </p>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
          {[
            { icon: '🔍', label: 'Code Review', desc: 'Paste code, get instant review with suggestions' },
            { icon: '🐛', label: 'Debug Help', desc: 'Share errors and get step-by-step solutions' },
            { icon: '📚', label: 'Learn Concepts', desc: 'Understand any programming concept with examples' },
          ].map((f) => (
            <div key={f.label} className="p-4 rounded-xl border border-border bg-surface text-left hover:border-muted transition-colors">
              <div className="text-2xl mb-2">{f.icon}</div>
              <div className="font-semibold text-text text-sm mb-1">{f.label}</div>
              <div className="text-text-dim text-xs leading-relaxed">{f.desc}</div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/signup"
            className="px-8 py-3 rounded-lg bg-accent hover:bg-purple-600 text-white font-semibold transition-all hover:shadow-lg hover:shadow-accent/20 hover:-translate-y-0.5"
          >
            Get Started Free
          </Link>
          <Link
            href="/login"
            className="px-8 py-3 rounded-lg border border-border hover:border-muted bg-surface text-text font-semibold transition-all hover:-translate-y-0.5"
          >
            Sign In
          </Link>
        </div>

        <p className="text-text-dim text-xs mt-8 font-mono">
          Built with Next.js · Supabase · Vercel · Gemini AI
        </p>
      </div>
    </main>
  );
}
