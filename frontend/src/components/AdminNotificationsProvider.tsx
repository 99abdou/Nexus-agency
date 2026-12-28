import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  getAdminNotifications,
  type AdminNotificationItem,
  type AdminNotificationsResponse,
} from '../lib/adminApi';
import { getAdminSession } from '../lib/auth';
import { showToast } from './Toast';

const POLL_INTERVAL_MS = 5000;
const SEEN_STORAGE_PREFIX = 'nexus_admin_seen_demande_id_';

export const ADMIN_DEMANDES_UPDATED_EVENT = 'nx-admin-demandes-updated';

interface AdminNotificationsContextValue {
  enabled: boolean;
  totalNouvelles: number;
  unreadCount: number;
  lastSeenId: number;
  notifications: AdminNotificationItem[];
  alertes: AdminNotificationsResponse['alertes'];
  justArrived: boolean;
  refreshNow: () => void;
  markAllAsSeen: () => void;
  markItemAsSeen: (id: number) => void;
}

const DEFAULT_ALERTES: AdminNotificationsResponse['alertes'] = {
  nb_echecs: 0,
  nb_attente_prolongee: 0,
  delai_alerte_minutes: 5,
};

const AdminNotificationsContext = createContext<AdminNotificationsContextValue>({
  enabled: false,
  totalNouvelles: 0,
  unreadCount: 0,
  lastSeenId: 0,
  notifications: [],
  alertes: DEFAULT_ALERTES,
  justArrived: false,
  refreshNow: () => {},
  markAllAsSeen: () => {},
  markItemAsSeen: () => {},
});

function getStorageKey(userId: number | string | undefined): string {
  return `${SEEN_STORAGE_PREFIX}${userId ?? 'anon'}`;
}

function readSeenId(key: string): number {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeSeenId(key: string, id: number): void {
  try {
    window.localStorage.setItem(key, String(id));
  } catch {
    // Stockage indisponible : on continue en mémoire
  }
}

export function AdminNotificationsProvider({ children }: { children: React.ReactNode }) {
  const session = getAdminSession();
  const userId = session?.user.id;
  const role = session?.user.role;
  const enabled = Boolean(session && (role === 'admin' || role === 'commercial'));
  const storageKey = useMemo(() => getStorageKey(userId), [userId]);

  const [totalNouvelles, setTotalNouvelles] = useState(0);
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);
  const [alertes, setAlertes] = useState<AdminNotificationsResponse['alertes']>(DEFAULT_ALERTES);
  const [lastSeenId, setLastSeenId] = useState<number>(() =>
    typeof window === 'undefined' ? 0 : readSeenId(storageKey),
  );
  const [justArrived, setJustArrived] = useState(false);

  const knownMaxIdRef = useRef<number | null>(null);
  const lastSeenRef = useRef<number>(lastSeenId);
  const inFlightRef = useRef(false);
  const pulseTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const stored = readSeenId(storageKey);
    lastSeenRef.current = stored;
    setLastSeenId(stored);
    knownMaxIdRef.current = null;
  }, [storageKey]);

  const triggerPulse = useCallback(() => {
    setJustArrived(true);
    if (pulseTimeoutRef.current !== null) {
      window.clearTimeout(pulseTimeoutRef.current);
    }
    pulseTimeoutRef.current = window.setTimeout(() => {
      setJustArrived(false);
      pulseTimeoutRef.current = null;
    }, 2600);
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!enabled || inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      const data = await getAdminNotifications();
      setTotalNouvelles(data.total_nouvelles);
      setNotifications(data.notifications);
      setAlertes(data.alertes || DEFAULT_ALERTES);

      const newMaxId = data.derniere_id || 0;
      const previousMaxId = knownMaxIdRef.current;

      if (previousMaxId === null) {
        knownMaxIdRef.current = newMaxId;
      } else if (newMaxId > previousMaxId) {
        const nouvellesArrivees = data.notifications.filter(
          (item) => item.id > previousMaxId && item.est_nouvelle,
        );
        knownMaxIdRef.current = newMaxId;

        if (nouvellesArrivees.length > 0) {
          triggerPulse();
          if (nouvellesArrivees.length === 1) {
            const d = nouvellesArrivees[0];
            showToast(`Nouvelle demande : ${d.reference} — ${d.nom}`, 'success');
          } else {
            showToast(
              `${nouvellesArrivees.length} nouvelles demandes de devis reçues`,
              'success',
            );
          }
          window.dispatchEvent(
            new CustomEvent(ADMIN_DEMANDES_UPDATED_EVENT, {
              detail: { count: nouvellesArrivees.length, latestId: newMaxId },
            }),
          );
        }
      }
    } catch {
      // Silencieux : ne pas polluer l'UI lors d'une coupure réseau passagère
    } finally {
      inFlightRef.current = false;
    }
  }, [enabled, triggerPulse]);

  useEffect(() => {
    if (!enabled) return;

    fetchNotifications();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchNotifications();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchNotifications();
      }
    };

    const handleFocus = () => {
      fetchNotifications();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      if (pulseTimeoutRef.current !== null) {
        window.clearTimeout(pulseTimeoutRef.current);
      }
    };
  }, [enabled, fetchNotifications]);

  const markAllAsSeen = useCallback(() => {
    const maxId = Math.max(
      knownMaxIdRef.current ?? 0,
      ...notifications.map((n) => n.id),
      0,
    );
    if (maxId > lastSeenRef.current) {
      lastSeenRef.current = maxId;
      setLastSeenId(maxId);
      writeSeenId(storageKey, maxId);
    }
  }, [notifications, storageKey]);

  const markItemAsSeen = useCallback(
    (id: number) => {
      if (id > lastSeenRef.current) {
        lastSeenRef.current = id;
        setLastSeenId(id);
        writeSeenId(storageKey, id);
      }
    },
    [storageKey],
  );

  const unreadCount = useMemo(() => {
    if (!enabled) return 0;
    const unseenNewInList = notifications.filter(
      (n) => n.est_nouvelle && n.id > lastSeenId,
    ).length;
    // Si la liste est tronquée (12 max) et que toutes les nouvelles affichées sont non lues,
    // on renvoie au moins totalNouvelles quand lastSeenId === 0.
    if (lastSeenId === 0 && totalNouvelles > unseenNewInList) {
      return totalNouvelles;
    }
    return unseenNewInList;
  }, [enabled, notifications, lastSeenId, totalNouvelles]);

  const value = useMemo<AdminNotificationsContextValue>(
    () => ({
      enabled,
      totalNouvelles,
      unreadCount,
      lastSeenId,
      notifications,
      alertes,
      justArrived,
      refreshNow: () => {
        void fetchNotifications();
      },
      markAllAsSeen,
      markItemAsSeen,
    }),
    [
      enabled,
      totalNouvelles,
      unreadCount,
      lastSeenId,
      notifications,
      alertes,
      justArrived,
      fetchNotifications,
      markAllAsSeen,
      markItemAsSeen,
    ],
  );

  return (
    <AdminNotificationsContext.Provider value={value}>
      {children}
    </AdminNotificationsContext.Provider>
  );
}

export function useAdminNotifications() {
  return useContext(AdminNotificationsContext);
}
