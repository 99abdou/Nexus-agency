import { getApiBaseUrl } from '../../lib/config';

export type UserRole = 'admin' | 'editeur' | 'commercial' | 'client';

export interface AuthUser {
  id: number;
  email: string;
  nom: string;
  role: UserRole;
}

export interface AuthSession {
  user: AuthUser;
  access: string;
  refresh: string;
}

const CLIENT_STORAGE_KEY = 'nexus_client_session';
const ADMIN_STORAGE_KEY = 'nexus_admin_session';

function lireSession(key: string): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

function ecrireSession(key: string, session: AuthSession | null): void {
  if (typeof window === 'undefined') return;
  if (!session) {
    window.localStorage.removeItem(key);
  } else {
    window.localStorage.setItem(key, JSON.stringify(session));
  }
}

export const getClientSession = () => lireSession(CLIENT_STORAGE_KEY);
export const setClientSession = (s: AuthSession | null) => ecrireSession(CLIENT_STORAGE_KEY, s);

export const getAdminSession = () => lireSession(ADMIN_STORAGE_KEY);
export const setAdminSession = (s: AuthSession | null) => ecrireSession(ADMIN_STORAGE_KEY, s);

async function postAuth(path: string, body: Record<string, string>): Promise<AuthSession> {
  const url = `${getApiBaseUrl()}${path}`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      `Impossible de joindre l'API (${getApiBaseUrl()}). Vérifiez que le backend Django tourne, puis réessayez.`,
    );
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (data?.erreurs) {
      const firstErr = Object.values(data.erreurs)[0];
      throw new Error(String(firstErr || 'Erreur de validation.'));
    }
    throw new Error(String(data?.detail || `Erreur d'authentification (${res.status}).`));
  }
  return data as AuthSession;
}

export async function registerClient(email: string, nom: string, password: string): Promise<AuthSession> {
  const session = await postAuth('/auth/register/', { email, nom, password });
  setClientSession(session);
  return session;
}

export async function loginClient(email: string, password: string): Promise<AuthSession> {
  const session = await postAuth('/auth/login/', { email, password });
  setClientSession(session);
  return session;
}

export async function loginAdmin(email: string, password: string): Promise<AuthSession> {
  const session = await postAuth('/auth/admin/login/', { email, password });
  setAdminSession(session);
  return session;
}

export async function refreshAccessToken(refresh: string): Promise<string> {
  const res = await fetch(`${getApiBaseUrl()}/auth/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ refresh }),
  });
  if (!res.ok) {
    throw new Error('Session expirée. Veuillez vous reconnecter.');
  }
  const data = (await res.json()) as { access: string };
  return data.access;
}

export async function fetchWithSession(
  sessionType: 'client' | 'admin',
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const getS = sessionType === 'admin' ? getAdminSession : getClientSession;
  const setS = sessionType === 'admin' ? setAdminSession : setClientSession;
  const session = getS();
  if (!session) {
    throw new Error('Authentification requise.');
  }

  const doFetch = (token: string) => {
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json');
    headers.set('Authorization', `Bearer ${token}`);
    if (!(init.body instanceof FormData) && init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(`${getApiBaseUrl()}${path}`, { ...init, headers });
  };

  let res = await doFetch(session.access);
  if (res.status === 401 && session.refresh) {
    try {
      const newAccess = await refreshAccessToken(session.refresh);
      setS({ ...session, access: newAccess });
      res = await doFetch(newAccess);
    } catch {
      setS(null);
      throw new Error('Session expirée. Veuillez vous reconnecter.');
    }
  }
  return res;
}

export interface ClientDemandeResume {
  reference: string;
  prestation: string;
  prestation_libelle: string;
  description: string;
  ville: string;
  echeance: string;
  budget_fcfa: number | null;
  etat_notification: string;
  created_at: string;
}

export async function getMesDemandes(): Promise<ClientDemandeResume[]> {
  const res = await fetchWithSession('client', '/auth/mes-demandes/');
  if (!res.ok) throw new Error('Impossible de charger vos demandes.');
  return res.json() as Promise<ClientDemandeResume[]>;
}

export async function changePassword(
  sessionType: 'client' | 'admin',
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
): Promise<string> {
  const res = await fetchWithSession(sessionType, '/auth/change-password/', {
    method: 'POST',
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
      confirm_password: confirmPassword,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (data?.erreurs) {
      const firstErr = Object.values(data.erreurs)[0];
      throw new Error(String(firstErr || 'Erreur de validation.'));
    }
    throw new Error(String(data?.detail || `Impossible de modifier le mot de passe (${res.status}).`));
  }
  return String(data?.detail || 'Mot de passe mis à jour avec succès.');
}
