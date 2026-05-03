import { MapPin } from 'lucide-react';

export default function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/30 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <a href="#top" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-cyprus-deepsea text-white shadow-sm">
            <MapPin size={18} strokeWidth={2.5} />
          </span>
          <div className="leading-tight">
            <div className="font-display text-lg font-bold text-cyprus-deepsea">Cyprus Happenings</div>
            <div className="text-[11px] uppercase tracking-wider text-cyprus-olive">what's on across the island</div>
          </div>
        </a>
        <nav className="hidden items-center gap-2 sm:flex">
          <a href="#featured" className="btn-ghost">Featured</a>
          <a href="#events" className="btn-ghost">All Events</a>
        </nav>
      </div>
    </header>
  );
}
