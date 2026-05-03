import axios from 'axios';
import * as staticAdapter from './staticAdapter';

const useStatic = String(import.meta.env.VITE_USE_STATIC_DATA || '').toLowerCase() === 'true';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

function clean(params) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null && v !== 'All')
  );
}

export async function fetchEvents(params = {}) {
  if (useStatic) return staticAdapter.fetchEvents(params);
  const { data } = await api.get('/events', { params: clean(params) });
  return data;
}

export async function fetchFeatured() {
  if (useStatic) return staticAdapter.fetchFeatured();
  const { data } = await api.get('/events/featured');
  return data.items || [];
}

export async function fetchMeta() {
  if (useStatic) return staticAdapter.fetchMeta();
  const { data } = await api.get('/events/meta');
  return data;
}

export async function fetchStats() {
  if (useStatic) return staticAdapter.fetchStats();
  const { data } = await api.get('/events/stats');
  return data;
}

export default api;
