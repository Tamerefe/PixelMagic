import { useEffect, useState } from 'react';

export type Route = 'themes' | 'customize' | 'days' | 'sites' | 'settings' | 'brand';
const ROUTES: Route[] = ['themes', 'customize', 'days', 'sites', 'settings', 'brand'];

function parse(): { route: Route; query: URLSearchParams } {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, qs = ''] = raw.split('?');
  const route = (ROUTES.includes(path as Route) ? path : 'themes') as Route;
  return { route, query: new URLSearchParams(qs) };
}

export function useRoute() {
  const [state, setState] = useState(parse);
  useEffect(() => {
    const on = () => {
      setState(parse());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return state;
}

export const go = (route: Route, query?: Record<string, string>) => {
  location.hash = `/${route}${query ? `?${new URLSearchParams(query)}` : ''}`;
};
