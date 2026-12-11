import type { Expertise, Realisation, ReglagesPublics } from './types';
import { getApiBaseUrl } from './config';

async function fetchApi<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${getApiBaseUrl()}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    throw new Error(`Erreur API NEXUS (${res.status}) sur ${path}`);
  }
  return res.json() as Promise<T>;
}

export async function getExpertises(): Promise<Expertise[]> {
  return fetchApi<Expertise[]>('/expertises/');
}

export async function getExpertise(slug: string): Promise<Expertise | null> {
  const url = `${getApiBaseUrl()}/expertises/${encodeURIComponent(slug)}/`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Erreur API NEXUS (${res.status})`);
  return res.json() as Promise<Expertise>;
}

export async function getRealisations(expertise?: string): Promise<Realisation[]> {
  const query = expertise ? `?expertise=${encodeURIComponent(expertise)}` : '';
  return fetchApi<Realisation[]>(`/realisations/${query}`);
}

export async function getRealisation(slug: string): Promise<Realisation | null> {
  const url = `${getApiBaseUrl()}/realisations/${encodeURIComponent(slug)}/`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Erreur API NEXUS (${res.status})`);
  return res.json() as Promise<Realisation>;
}

export async function getReglagesPublics(): Promise<ReglagesPublics> {
  return fetchApi<ReglagesPublics>('/reglages/');
}

export async function getPreviewRealisation(slug: string, token: string): Promise<Realisation & { status: string; est_previsualisation: boolean }> {
  return fetchApi(`/preview/realisations/${encodeURIComponent(slug)}/?token=${encodeURIComponent(token)}`, {
    cache: 'no-store',
  });
}

export async function getPreviewExpertise(slug: string, token: string): Promise<Expertise & { status: string; est_previsualisation: boolean }> {
  return fetchApi(`/preview/expertises/${encodeURIComponent(slug)}/?token=${encodeURIComponent(token)}`, {
    cache: 'no-store',
  });
}

export async function getSitemapSlugs(): Promise<{
  expertises: string[];
  realisations: string[];
}> {
  const [expertises, realisations] = await Promise.all([
    getExpertises(),
    getRealisations(),
  ]);
  return {
    expertises: expertises.map((e) => e.slug),
    realisations: realisations.map((r) => r.slug),
  };
}
