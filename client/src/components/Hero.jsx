import { Search } from 'lucide-react';

export default function Hero({ stats, onSearch, query, setQuery }) {
  return (
    <section
      id="top"
      className="relative overflow-hidden bg-gradient-to-br from-cyprus-deepsea via-cyprus-sea to-cyprus-olive"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-40 mix-blend-overlay"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1504457047772-27faf1c00561?w=1600&q=80')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div className="relative mx-auto max-w-6xl px-4 py-14 text-white sm:px-6 sm:py-20 lg:py-24">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs uppercase tracking-widest backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-cyprus-sun" />
          Live event feed for Cyprus
        </p>
        <h1 className="font-display text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
          Discover what's happening<br className="hidden sm:block" /> across Cyprus this week.
        </h1>
        <p className="mt-4 max-w-2xl text-base text-white/85 sm:text-lg">
          Festivals, concerts, sports, hidden tavernas and unique places — auto-aggregated daily from across the
          island so you never miss a beat.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearch?.();
          }}
          className="mt-6 flex max-w-xl items-center gap-2 rounded-full bg-white/95 p-1.5 shadow-card"
        >
          <div className="grid h-10 w-10 place-items-center rounded-full text-cyprus-deepsea">
            <Search size={18} />
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search wine festival, concert, marathon…"
            className="flex-1 bg-transparent text-sm text-cyprus-ink placeholder:text-slate-400 focus:outline-none"
          />
          <button type="submit" className="btn-primary">Search</button>
        </form>

        {stats && (
          <div className="mt-8 grid max-w-2xl grid-cols-3 gap-3 text-center sm:gap-6">
            <Stat label="Upcoming" value={stats.upcoming ?? 0} />
            <Stat label="Cities" value={(stats.byCity || []).length} />
            <Stat label="Categories" value={(stats.byType || []).length} />
          </div>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl bg-white/10 px-3 py-3 backdrop-blur">
      <div className="font-display text-2xl font-bold text-white sm:text-3xl">{value}</div>
      <div className="text-[11px] uppercase tracking-wider text-white/75">{label}</div>
    </div>
  );
}
