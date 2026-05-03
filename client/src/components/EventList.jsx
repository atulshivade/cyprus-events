import EventCard from './EventCard';
import { CalendarX } from 'lucide-react';

export default function EventList({ events, loading, page, pages, onPageChange, error }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-80 animate-pulse rounded-2xl bg-white shadow-card" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
        Failed to load events: {error}
      </div>
    );
  }

  if (!events || events.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white/50 p-10 text-center">
        <CalendarX className="mx-auto mb-3 text-slate-400" size={32} />
        <h3 className="font-display text-lg font-bold text-cyprus-deepsea">No events match your filters</h3>
        <p className="mt-1 text-sm text-slate-600">Try widening your date range or clearing the city filter.</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((ev) => (
          <EventCard key={ev._id} event={ev} />
        ))}
      </div>

      {pages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="btn-ghost disabled:opacity-40"
          >
            ← Previous
          </button>
          <span className="text-sm text-slate-600">
            Page <strong>{page}</strong> of {pages}
          </span>
          <button
            type="button"
            disabled={page >= pages}
            onClick={() => onPageChange(page + 1)}
            className="btn-ghost disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      )}
    </>
  );
}
