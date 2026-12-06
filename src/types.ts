export type CatSex = 'Macho' | 'Hembra' | 'No especificado';

export type RecordType = 'control' | 'vacuna' | 'peluqueria' | 'alimento' | 'piedras';

export type ReminderStatus = 'overdue' | 'soon' | 'upcoming' | 'completed' | 'none';

export type ActiveTab = 'recordatorios' | 'gatos' | 'historial' | 'respaldo';

export interface CatProfile {
  id: string;
  name: string;
  birthDate?: string; // YYYY-MM-DD
  approxAge?: string;
  weightKg?: number;
  sex: CatSex;
  notes?: string;
  createdAt: string;
}

export interface CareRecord {
  id: string;
  catId: string; // Cat ID or 'ALL' (only for alimento / piedras)
  type: RecordType;
  date: string; // YYYY-MM-DD
  nextDate?: string; // YYYY-MM-DD
  notes?: string;
  cost?: number;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

export interface AppBackupData {
  version: number;
  exportedAt: string;
  cats: CatProfile[];
  records: CareRecord[];
}

export const ALL_CATS_ID = 'ALL';

export const WARNING_DAYS = 7;

export const RECORD_TYPE_LABELS: Record<RecordType, string> = {
  control: 'Control veterinario',
  vacuna: 'Vacuna',
  peluqueria: 'Peluquería',
  alimento: 'Alimento',
  piedras: 'Piedras sanitarias',
};

export const RECORD_TYPES_LIST: { value: RecordType; label: string; allowsAllCats: boolean }[] = [
  { value: 'control', label: 'Control veterinario', allowsAllCats: false },
  { value: 'vacuna', label: 'Vacuna', allowsAllCats: false },
  { value: 'peluqueria', label: 'Peluquería', allowsAllCats: false },
  { value: 'alimento', label: 'Alimento', allowsAllCats: true },
  { value: 'piedras', label: 'Piedras sanitarias', allowsAllCats: true },
];

export const SHARED_RECORD_TYPES: RecordType[] = ['alimento', 'piedras'];
