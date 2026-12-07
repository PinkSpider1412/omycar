import { createContext, useContext, useState, type ReactNode } from 'react';

import { Colors } from '@/constants/theme';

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

// Sample data so the screens and charts are not empty on first launch.
// Data lives in memory only: it resets when the app reloads.
const SAMPLE_CAR: Car = {
  brand: 'Hyundai',
  model: 'Accent',
  fuel: 'Diesel',
  year: '2018',
  plate: '',
};

const SAMPLE_LOGS: LogEntry[] = [
  { id: 's1', type: 'kilometrage', date: '2026-08-26', km: 90000 },
  { id: 's2', type: 'carburant', date: '2026-09-02', km: 91200, amount: 500, liters: 33 },
  { id: 's3', type: 'reparation', date: '2026-09-09', km: 92100, amount: 1300, note: 'Vidange + filtres' },
  { id: 's4', type: 'carburant', date: '2026-09-28', km: 95000, amount: 600, liters: 40 },
  { id: 's5', type: 'depense', date: '2026-10-05', amount: 350, note: 'Assurance (mensualité)' },
  { id: 's6', type: 'carburant', date: '2026-10-14', km: 96800, amount: 600, liters: 40 },
  { id: 's7', type: 'kilometrage', date: '2026-11-03', km: 98500 },
  { id: 's8', type: 'carburant', date: '2026-11-20', km: 99400, amount: 550, liters: 36 },
];

export type AuthProvider = 'google' | 'apple' | 'email';
export type User = { provider: AuthProvider; name?: string; email?: string };

type CarStore = {
  user: User | null;
  /** Mock sign-in: no real authentication yet. */
  signIn: (user: User) => void;
  signOut: () => void;
  car: Car;
  logs: LogEntry[];
  updateCar: (car: Car) => void;
  addLog: (log: Omit<LogEntry, 'id'>) => void;
  removeLog: (id: string) => void;
};

const CarContext = createContext<CarStore | null>(null);

export function CarProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [car, setCar] = useState<Car>(SAMPLE_CAR);
  const [logs, setLogs] = useState<LogEntry[]>(SAMPLE_LOGS);

  const store: CarStore = {
    user,
    signIn: setUser,
    signOut: () => setUser(null),
    car,
    logs,
    updateCar: setCar,
    addLog: (log) =>
      setLogs((prev) => [...prev, { ...log, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` }]),
    removeLog: (id) => setLogs((prev) => prev.filter((l) => l.id !== id)),
  };

  return <CarContext.Provider value={store}>{children}</CarContext.Provider>;
}

export function useCarStore(): CarStore {
  const store = useContext(CarContext);
  if (!store) throw new Error('useCarStore must be used inside CarProvider');
  return store;
}

export function carTitle(car: Car): string {
  return [car.brand, car.model, car.fuel].filter(Boolean).join(' | ') || 'Ma voiture';
}
