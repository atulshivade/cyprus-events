import { useEffect, useMemo, useState } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import FeaturedEvents from './components/FeaturedEvents';
import Filters from './components/Filters';
import EventList from './components/EventList';
import Footer from './components/Footer';
import useEvents from './hooks/useEvents';
import { fetchFeatured, fetchMeta, fetchStats } from './services/api';

const DEFAULT_FILTERS = {
  q: '',
  city: 'All',
  type: 'All',
  ageGroup: 'All',
  startFrom: '',
  startTo: '',
  isFree: '',
  page: 1,
  limit: 12,
};

export default function App() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [meta, setMeta] = useState({ cities: [], types: [] });
  const [featured, setFeatured] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchMeta().then(setMeta).catch(() => {});
    fetchStats().then(setStats).catch(() => {});
    fetchFeatured()
      .then(setFeatured)
      .catch(() => setFeatured([]))
      .finally(() => setFeaturedLoading(false));
  }, []);

  const queryFilters = useMemo(() => filters, [filters]);
  const { items, total, page, pages, loading, error } = useEvents(queryFilters);

  const handleSearch = () => {
    setFilters((f) => ({ ...f, q: searchInput.trim(), page: 1 }));
    requestAnimationFrame(() => {
      document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' });
    });
  };

  const reset = () => {
    setSearchInput('');
    setFilters(DEFAULT_FILTERS);
  };

  return (
    <div className="min-h-screen bg-cyprus-sand/30">
      <Header />

      <Hero
        stats={stats}
        query={searchInput}
        setQuery={setSearchInput}
        onSearch={handleSearch}
      />

      <FeaturedEvents events={featured} loading={featuredLoading} />

      <main id="events" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-bold text-cyprus-deepsea sm:text-3xl">
            Upcoming events
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Browse {total > 0 ? total : 'all'} upcoming events across Cyprus. Filter by city, type, dates and price.
          </p>
        </div>

        <Filters meta={meta} filters={filters} setFilters={setFilters} onReset={reset} count={total} />

        <div className="mt-8">
          <EventList
            events={items}
            loading={loading}
            page={page}
            pages={pages}
            error={error}
            onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}
