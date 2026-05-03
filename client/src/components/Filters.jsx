import { Filter, X } from 'lucide-react';

export default function Filters({ meta, filters, setFilters, onReset, count }) {
  const update = (patch) => setFilters((f) => ({ ...f, ...patch, page: 1 }));

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-cyprus-deepsea">
          <Filter size={18} /> Filters
        </h2>
        {count != null && (
          <span className="text-xs font-medium text-slate-500">{count} matching</span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="City">
          <select
            className="input-base"
            value={filters.city}
            onChange={(e) => update({ city: e.target.value })}
          >
            <option>All</option>
            {meta.cities?.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>

        <Field label="Type">
          <select
            className="input-base"
            value={filters.type}
            onChange={(e) => update({ type: e.target.value })}
          >
            <option>All</option>
            {meta.types?.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>

        <Field label="Age group">
          <select
            className="input-base"
            value={filters.ageGroup}
            onChange={(e) => update({ ageGroup: e.target.value })}
          >
            <option>All</option>
            {meta.ageGroups?.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </Field>

        <Field label="From">
          <input
            type="date"
            className="input-base"
            value={filters.startFrom}
            onChange={(e) => update({ startFrom: e.target.value })}
          />
        </Field>

        <Field label="To">
          <input
            type="date"
            className="input-base"
            value={filters.startTo}
            onChange={(e) => update({ startTo: e.target.value })}
          />
        </Field>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Quick picks:</span>
        <QuickChip onClick={() => update({ ageGroup: 'Family', type: 'All' })}>Family-friendly</QuickChip>
        <QuickChip onClick={() => update({ ageGroup: 'Kids 0-5', type: 'All' })}>Toddlers</QuickChip>
        <QuickChip onClick={() => update({ ageGroup: 'Kids 6-12', type: 'All' })}>Kids 6-12</QuickChip>
        <QuickChip onClick={() => update({ ageGroup: 'Teens 13-17', type: 'All' })}>Teens</QuickChip>
        <QuickChip onClick={() => update({ type: 'Adventure', ageGroup: 'All' })}>Adventures</QuickChip>
        <QuickChip onClick={() => update({ type: 'Nature', ageGroup: 'All' })}>Parks &amp; Nature</QuickChip>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={filters.isFree === 'true'}
            onChange={(e) => update({ isFree: e.target.checked ? 'true' : '' })}
            className="h-4 w-4 rounded border-slate-300 text-cyprus-deepsea focus:ring-cyprus-sea"
          />
          Free events only
        </label>

        <button type="button" onClick={onReset} className="btn-ghost ml-auto">
          <X size={14} /> Reset
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</span>
      {children}
    </label>
  );
}

function QuickChip({ children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-cyprus-deepsea/15 bg-white px-3 py-1 text-xs font-medium text-cyprus-deepsea transition hover:border-cyprus-sea hover:bg-cyprus-sea/10"
    >
      {children}
    </button>
  );
}
