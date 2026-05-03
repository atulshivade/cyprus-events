import { Calendar, MapPin, Tag, ExternalLink, Users, Search } from 'lucide-react';
import { formatDayMonth, formatRange, fallbackImage, googleSearchUrl } from '../utils/format';

const AGE_STYLES = {
  'Family': 'bg-cyprus-sun/15 text-amber-700 ring-cyprus-sun/40',
  'Kids 0-5': 'bg-pink-100 text-pink-700 ring-pink-300',
  'Kids 6-12': 'bg-emerald-100 text-emerald-700 ring-emerald-300',
  'Teens 13-17': 'bg-indigo-100 text-indigo-700 ring-indigo-300',
  'Adults': 'bg-slate-100 text-slate-700 ring-slate-300',
  '18+': 'bg-rose-100 text-rose-700 ring-rose-300',
  'All Ages': 'bg-cyprus-sea/10 text-cyprus-deepsea ring-cyprus-deepsea/20',
};

export default function EventCard({ event, compact = false }) {
  const { day, month } = formatDayMonth(event.startDate);
  const dateRange = formatRange(event.startDate, event.endDate);
  const image = event.imageUrl || fallbackImage(event.type || event.city || 'cyprus');

  return (
    <article
      className={`group flex animate-fade-in-up flex-col overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-lg ${
        compact ? 'h-full' : ''
      }`}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-cyprus-sand">
        <img
          src={image}
          alt={event.title}
          loading="lazy"
          onError={(e) => { e.currentTarget.src = fallbackImage(event.city); }}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-col items-center rounded-xl bg-white/95 px-3 py-1.5 text-cyprus-deepsea shadow">
          <span className="font-display text-xl font-bold leading-none">{day}</span>
          <span className="text-[10px] font-semibold tracking-widest">{month}</span>
        </div>
        {event.featured && (
          <span className="absolute right-3 top-3 rounded-full bg-cyprus-sun px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cyprus-ink shadow">
            Featured
          </span>
        )}
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center gap-1.5">
          <span className="chip">
            <Tag size={11} /> {event.type || 'Event'}
          </span>
          {event.ageGroup && (
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${AGE_STYLES[event.ageGroup] || AGE_STYLES['All Ages']}`}>
              <Users size={10} /> {event.ageGroup}
            </span>
          )}
          {event.isFree ? (
            <span className="chip bg-cyprus-olive/10 text-cyprus-olive ring-cyprus-olive/30">Free</span>
          ) : event.priceText ? (
            <span className="chip">{event.priceText}</span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="font-display text-lg font-bold leading-snug text-cyprus-ink sm:text-xl">
          {event.title}
        </h3>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <Calendar size={12} className="text-cyprus-sea" /> {dateRange}
            {event.timeText ? ` · ${event.timeText}` : ''}
          </span>
          {(event.venue || event.city) && (
            <span className="inline-flex items-center gap-1">
              <MapPin size={12} className="text-cyprus-terracotta" />
              {[event.venue, event.city].filter(Boolean).join(', ')}
            </span>
          )}
        </div>

        {!compact && event.description && (
          <p className="mt-3 line-clamp-3 text-sm text-slate-600">{event.description}</p>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
          <span className="text-[11px] uppercase tracking-wider text-slate-400">{event.sourceName}</span>
          <div className="flex items-center gap-3">
            <a
              href={googleSearchUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-cyprus-sea"
              title="Search for this event"
            >
              <Search size={12} /> Search
            </a>
            {event.sourceUrl && (
              <a
                href={event.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-semibold text-cyprus-deepsea hover:text-cyprus-sea"
              >
                View source <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
