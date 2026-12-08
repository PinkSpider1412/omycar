import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { Colors } from '@/constants/theme';
import { api } from '@/lib/api';
import { authClient } from '@/lib/auth-client';

export type LogType = 'kilometrage' | 'carburant' | 'reparation' | 'depense';
export type FuelType = 'Diesel' | 'Essence' | 'Hybride' | 'Électrique';

export type LogEntry = {
  id: string;
  type: LogType;
  /** YYYY-MM-DD */
  date: string;
  km?: number;
  /** Amount in DH */
  amount?: number;
  liters?: number;
  note?: string;
};

export type Car = {
  brand: string;
  model: string;
  fuel: FuelType;
  year: string;
  plate: string;
};

export const FUEL_TYPES: FuelType[] = ['Diesel', 'Essence', 'Hybride', 'Électrique'];

type FieldRule = 'required' | 'optional' | 'hidden';

export const LOG_META: Record<
  LogType,
  {
    label: string;
    listTitle: string;
    icon: 'counter' | 'gas-station' | 'car-wrench' | 'wallet-outline';
    color: string;
    fields: { km: FieldRule; amount: FieldRule; liters: FieldRule; note: FieldRule };
  }
> = {
  kilometrage: {
    label: 'Kilométrage',
    listTitle: 'Kilométrage',
    icon: 'counter',
    color: Colors.danger,
    fields: { km: 'required', amount: 'hidden', liters: 'hidden', note: 'optional' },
  },
  carburant: {
    label: 'Carburant',
    listTitle: 'Remplissage',
    icon: 'gas-station',
    color: Colors.primary,
    fields: { km: 'required', amount: 'required', liters: 'optional', note: 'hidden' },
  },
  reparation: {
    label: 'Réparation',
    listTitle: 'Réparation',
    icon: 'car-wrench',
    color: '#3A3A3A',
    fields: { km: 'optional', amount: 'required', liters: 'hidden', note: 'required' },
  },
  depense: {
    label: 'Dépense',
    listTitle: 'Dépense',
    icon: 'wallet-outline',
    color: '#5B5B5B',
    fields: { km: 'optional', amount: 'required', liters: 'hidden', note: 'required' },
  },
};

export const LOG_TYPES = Object.keys(LOG_META) as LogType[];

const EMPTY_CAR: Car = { brand: '', model: '', fuel: 'Diesel', year: '', plate: '' };

export type User = { id: string; name: string; email: string };

type CarStore = {
  /** Signed-in user, from the Better Auth session (null when signed out). */
  user: User | null;
  /** True while the saved session is being restored at app start. */
  sessionPending: boolean;
  /** True while the user's car and logs are loading from the API. */
  dataLoading: boolean;
  /** Error from the last data load, if any. */
  dataError: string | null;
  /**
   * True when the signed-in user has no car saved yet (show onboarding),
   * false when they do, null while that is still unknown (first load).
   */
  needsOnboarding: boolean | null;
  reload: () => void;
  signOut: () => Promise<void>;
  car: Car;
  logs: LogEntry[];
  /** These save to the API and throw an ApiError if the server refuses. */
  updateCar: (car: Car) => Promise<void>;
  addLog: (log: Omit<LogEntry, 'id'>) => Promise<void>;
  removeLog: (id: string) => Promise<void>;
};

type Loaded = {
  userId: string;
  reloadKey: number;
  /** Whether a car is saved on the server; null if the first load failed. */
  hasCar: boolean | null;
  car: Car;
  logs: LogEntry[];
  error: string | null;
};

const CarContext = createContext<CarStore | null>(null);

export function CarProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending } = authClient.useSession();
  const user: User | null = session?.user
    ? { id: session.user.id, name: session.user.name, email: session.user.email }
    : null;
  const userId = user?.id ?? null;

  const [reloadKey, setReloadKey] = useState(0);
  // Server data, tagged with the user and load it belongs to, so data from a
  // previous account is never shown after switching users.
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    api
      .getData()
      .then((data) => {
        if (!cancelled)
          setLoaded({
            userId,
            reloadKey,
            hasCar: data.car !== null,
            car: data.car ? { ...EMPTY_CAR, ...data.car } : EMPTY_CAR,
            logs: data.logs,
            error: null,
          });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const error = e instanceof Error ? e.message : 'Erreur de chargement';
        // Keep what this user already sees; just report the failure.
        setLoaded((prev) =>
          prev?.userId === userId
            ? { ...prev, reloadKey, error }
            : { userId, reloadKey, hasCar: null, car: EMPTY_CAR, logs: [], error },
        );
      });
    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey]);

  const current = userId && loaded?.userId === userId ? loaded : null;
  const upToDate = current?.reloadKey === reloadKey;

  const patch = (fn: (prev: Loaded) => Loaded) => setLoaded((prev) => (prev?.userId === userId ? fn(prev) : prev));

  const store: CarStore = {
    user,
    sessionPending: isPending,
    dataLoading: !!userId && !upToDate,
    dataError: upToDate ? current.error : null,
    // If the first load failed we don't know: open the app (it shows the error + retry).
    needsOnboarding: current ? current.hasCar === false : null,
    reload: () => setReloadKey((k) => k + 1),
    signOut: async () => {
      await authClient.signOut();
    },
    car: current?.car ?? EMPTY_CAR,
    logs: current?.logs ?? [],
    updateCar: async (next) => {
      const { car: saved } = await api.saveCar(next);
      patch((prev) => ({ ...prev, hasCar: true, car: { ...EMPTY_CAR, ...saved } }));
    },
    addLog: async (log) => {
      const { log: saved } = await api.addLog(log);
      patch((prev) => ({ ...prev, logs: [...prev.logs, saved] }));
    },
    removeLog: async (id) => {
      await api.deleteLog(id);
      patch((prev) => ({ ...prev, logs: prev.logs.filter((l) => l.id !== id) }));
    },
  };

  return <CarContext.Provider value={store}>{children}</CarContext.Provider>;
}

export function useCarStore(): CarStore {
  const store = useContext(CarContext);
  if (!store) throw new Error('useCarStore must be used inside CarProvider');
  return store;
}

export function carTitle(car: Car): string {
  const details = [car.brand, car.model, car.fuel].filter(Boolean).join(' | ');
  return details || 'Ma voiture';
}
