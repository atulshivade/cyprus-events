import EventCard from './EventCard';
import { Sparkles } from 'lucide-react';

export default function FeaturedEvents({ events, loading }) {
  if (!loading && (!events || events.length === 0)) return null;

  return (
    <section id="featured" className="mx-auto max-w-6xl px-4 pb-2 pt-10 sm:px-6 sm:pt-14">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-cyprus-sun">
            <Sparkles size={14} /> This week
          </p>
          <h2 className="font-display text-2xl font-bold text-cyprus-deepsea sm:text-3xl">Featured Events</h2>
        </div>
        <a href="#events" className="hidden text-sm font-semibold text-cyprus-deepsea hover:text-cyprus-sea sm:inline">
          See all events →
        </a>
      </div>

      {loading ? (
        <div className="flex gap-4 overflow-x-auto pb-2 scroll-fade-mask">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-72 w-[280px] flex-none animate-pulse rounded-2xl bg-white shadow-card" />
          ))}
        </div>
      ) : (
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 scroll-fade-mask sm:mx-0 sm:px-0">
          {events.map((ev) => (
            <div key={ev._id} className="w-[280px] flex-none snap-start sm:w-[320px]">
              <EventCard event={ev} compact />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
