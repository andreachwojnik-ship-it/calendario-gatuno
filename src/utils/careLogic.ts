import {
  ALL_CATS_ID,
  AppBackupData,
  CareRecord,
  CatProfile,
  CatSex,
  RecordType,
  ReminderStatus,
  SHARED_RECORD_TYPES,
  WARNING_DAYS,
} from '../types';

export const STORAGE_KEY_CATS = 'libreta_felina_cats_v1';
export const STORAGE_KEY_RECORDS = 'libreta_felina_records_v1';

const VALID_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const VALID_RECORD_TYPES: RecordType[] = ['control', 'vacuna', 'peluqueria', 'alimento', 'piedras'];
const VALID_SEX_VALUES: CatSex[] = ['Macho', 'Hembra', 'No especificado'];

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Returns today's date in local time as YYYY-MM-DD (avoids UTC day shifts).
 */
export function getTodayISO(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidISODate(value: string): boolean {
  if (!VALID_DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

/**
 * Computes exact calendar day difference: targetISO - fromISO.
 * Negative means targetISO is in the past; 0 means today; positive means in the future.
 */
export function diffCalendarDays(fromISO: string, targetISO: string): number {
  const [fy, fm, fd] = fromISO.split('-').map(Number);
  const [ty, tm, td] = targetISO.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const targetUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((targetUtc - fromUtc) / 86_400_000);
}

export function formatDateES(isoDate?: string): string {
  if (!isoDate || !isValidISODate(isoDate)) return '—';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

export function formatPesos(amount?: number): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return '—';
  const hasDecimals = Math.abs(amount % 1) > 0.001;
  const formatted = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
  return `$ ${formatted}`;
}

export function formatWeight(weightKg?: number): string {
  if (weightKg === undefined || weightKg === null || Number.isNaN(weightKg)) return 'Sin registrar';
  const formatted = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(weightKg);
  return `${formatted} kg`;
}

export function calculateCatAge(
  birthDate?: string,
  approxAge?: string,
  todayISO: string = getTodayISO()
): string {
  if (birthDate && isValidISODate(birthDate)) {
    const [by, bm, bd] = birthDate.split('-').map(Number);
    const [ty, tm, td] = todayISO.split('-').map(Number);

    if (diffCalendarDays(todayISO, birthDate) > 0) {
      return 'Fecha inválida';
    }

    let years = ty - by;
    let months = tm - bm;
    if (td < bd) {
      months -= 1;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    if (years === 0 && months === 0) return 'Menos de 1 mes';
    if (years === 0) return months === 1 ? '1 mes' : `${months} meses`;
    if (months === 0) return years === 1 ? '1 año' : `${years} años`;
    const yearLabel = years === 1 ? '1 año' : `${years} años`;
    const monthLabel = months === 1 ? '1 mes' : `${months} meses`;
    return `${yearLabel} y ${monthLabel}`;
  }

  if (approxAge && approxAge.trim().length > 0) {
    return approxAge.trim();
  }

  return 'Edad sin registrar';
}

export interface ReminderEvaluation {
  status: ReminderStatus;
  daysDiff: number | null;
  label: string;
  detail: string;
}

export function evaluateReminder(
  record: Pick<CareRecord, 'nextDate' | 'completed'>,
  todayISO: string = getTodayISO(),
  warningDays: number = WARNING_DAYS
): ReminderEvaluation {
  if (!record.nextDate || !isValidISODate(record.nextDate)) {
    return { status: 'none', daysDiff: null, label: 'Sin recordatorio', detail: '' };
  }

  if (record.completed) {
    return { status: 'completed', daysDiff: null, label: 'Realizado', detail: formatDateES(record.nextDate) };
  }

  const days = diffCalendarDays(todayISO, record.nextDate);

  if (days < 0) {
    const abs = Math.abs(days);
    return {
      status: 'overdue',
      daysDiff: days,
      label: 'Vencido',
      detail: abs === 1 ? 'Venció ayer' : `Venció hace ${abs} días`,
    };
  }

  if (days === 0) {
    return {
      status: 'soon',
      daysDiff: 0,
      label: 'Vence hoy',
      detail: 'Vence hoy',
    };
  }

  if (days <= warningDays) {
    return {
      status: 'soon',
      daysDiff: days,
      label: 'Vence pronto',
      detail: days === 1 ? 'Vence mañana' : `Vence en ${days} días`,
    };
  }

  return {
    status: 'upcoming',
    daysDiff: days,
    label: 'Próximo',
    detail: `En ${days} días`,
  };
}

export function supportsAllCats(type: RecordType): boolean {
  return SHARED_RECORD_TYPES.includes(type);
}

export interface CatFormInput {
  name: string;
  birthDate: string;
  approxAge: string;
  weightKg: string;
  sex: CatSex;
  notes: string;
}

export function validateCatInput(
  input: CatFormInput,
  todayISO: string = getTodayISO()
): { valid: boolean; errors: Partial<Record<keyof CatFormInput, string>>; parsedWeight?: number } {
  const errors: Partial<Record<keyof CatFormInput, string>> = {};
  const trimmedName = input.name.trim();

  if (!trimmedName) {
    errors.name = 'Ingresá el nombre del gato.';
  } else if (trimmedName.length > 60) {
    errors.name = 'El nombre no puede superar los 60 caracteres.';
  }

  if (input.birthDate.trim()) {
    if (!isValidISODate(input.birthDate)) {
      errors.birthDate = 'La fecha de nacimiento no es válida.';
    } else if (diffCalendarDays(todayISO, input.birthDate) > 0) {
      errors.birthDate = 'La fecha de nacimiento no puede ser posterior a hoy.';
    }
  }

  let parsedWeight: number | undefined;
  const rawWeight = input.weightKg.trim().replace(',', '.');
  if (rawWeight !== '') {
    const num = Number(rawWeight);
    if (!Number.isFinite(num) || num <= 0 || num > 30) {
      errors.weightKg = 'Ingresá un peso válido mayor a 0 y hasta 30 kg.';
    } else {
      parsedWeight = Math.round(num * 100) / 100;
    }
  }

  if (!VALID_SEX_VALUES.includes(input.sex)) {
    errors.sex = 'Seleccioná una opción válida.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    parsedWeight,
  };
}

export interface RecordFormInput {
  catId: string;
  type: RecordType;
  date: string;
  nextDate: string;
  notes: string;
  cost: string;
  completed: boolean;
}

export function validateRecordInput(
  input: RecordFormInput,
  cats: CatProfile[]
): { valid: boolean; errors: Partial<Record<keyof RecordFormInput, string>>; parsedCost?: number } {
  const errors: Partial<Record<keyof RecordFormInput, string>> = {};

  if (!VALID_RECORD_TYPES.includes(input.type)) {
    errors.type = 'Seleccioná un tipo de evento válido.';
  }

  if (!input.catId) {
    errors.catId = 'Seleccioná un gato.';
  } else if (input.catId === ALL_CATS_ID) {
    if (!supportsAllCats(input.type)) {
      errors.catId = 'Solo Alimento y Piedras sanitarias pueden asignarse a "Todos los gatos".';
    }
  } else if (!cats.some((c) => c.id === input.catId)) {
    errors.catId = 'El gato seleccionado no existe.';
  }

  if (!input.date.trim()) {
    errors.date = 'Ingresá la fecha del evento.';
  } else if (!isValidISODate(input.date)) {
    errors.date = 'La fecha del evento no es válida.';
  }

  if (input.nextDate.trim()) {
    if (!isValidISODate(input.nextDate)) {
      errors.nextDate = 'La fecha próxima no es válida.';
    } else if (isValidISODate(input.date) && diffCalendarDays(input.date, input.nextDate) < 0) {
      errors.nextDate = 'La fecha próxima no puede ser anterior a la fecha del evento.';
    }
  }

  let parsedCost: number | undefined;
  const rawCost = input.cost.trim().replace(',', '.');
  if (rawCost !== '') {
    const num = Number(rawCost);
    if (!Number.isFinite(num) || num < 0) {
      errors.cost = 'El costo debe ser un número mayor o igual a 0.';
    } else {
      parsedCost = Math.round(num * 100) / 100;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    parsedCost,
  };
}

export function sumRecordCosts(records: CareRecord[]): number {
  const totalCents = records.reduce((acc, rec) => {
    if (typeof rec.cost === 'number' && Number.isFinite(rec.cost) && rec.cost >= 0) {
      return acc + Math.round(rec.cost * 100);
    }
    return acc;
  }, 0);
  return totalCents / 100;
}

export function loadFromStorage(): { cats: CatProfile[]; records: CareRecord[]; error?: string } {
  try {
    const rawCats = localStorage.getItem(STORAGE_KEY_CATS);
    const rawRecords = localStorage.getItem(STORAGE_KEY_RECORDS);
    const cats = rawCats ? (JSON.parse(rawCats) as CatProfile[]) : [];
    const records = rawRecords ? (JSON.parse(rawRecords) as CareRecord[]) : [];
    return {
      cats: Array.isArray(cats) ? cats : [],
      records: Array.isArray(records) ? records : [],
    };
  } catch {
    return {
      cats: [],
      records: [],
      error: 'No se pudieron leer los datos guardados en este navegador.',
    };
  }
}

export function saveToStorage(cats: CatProfile[], records: CareRecord[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY_CATS, JSON.stringify(cats));
    localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}

export function parseBackupJSON(rawText: string): {
  valid: boolean;
  data?: { cats: CatProfile[]; records: CareRecord[] };
  error?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, error: 'El archivo no tiene un formato JSON válido.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'La estructura del archivo de respaldo no es válida.' };
  }

  const candidate = parsed as Partial<AppBackupData>;
  if (!Array.isArray(candidate.cats) || !Array.isArray(candidate.records)) {
    return { valid: false, error: 'El respaldo debe contener las listas de gatos y registros.' };
  }

  const sanitizedCats: CatProfile[] = [];
  const catIds = new Set<string>();

  for (const item of candidate.cats) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Partial<CatProfile>;
    if (typeof c.id !== 'string' || !c.id.trim()) continue;
    if (typeof c.name !== 'string' || !c.name.trim()) continue;

    const sex: CatSex = VALID_SEX_VALUES.includes(c.sex as CatSex)
      ? (c.sex as CatSex)
      : 'No especificado';

    sanitizedCats.push({
      id: c.id.trim(),
      name: c.name.trim().slice(0, 60),
      birthDate: typeof c.birthDate === 'string' && isValidISODate(c.birthDate) ? c.birthDate : undefined,
      approxAge: typeof c.approxAge === 'string' && c.approxAge.trim() ? c.approxAge.trim() : undefined,
      weightKg:
        typeof c.weightKg === 'number' && Number.isFinite(c.weightKg) && c.weightKg > 0 && c.weightKg <= 30
          ? c.weightKg
          : undefined,
      sex,
      notes: typeof c.notes === 'string' && c.notes.trim() ? c.notes.trim() : undefined,
      createdAt: typeof c.createdAt === 'string' ? c.createdAt : new Date().toISOString(),
    });
    catIds.add(c.id.trim());
  }

  const sanitizedRecords: CareRecord[] = [];
  for (const item of candidate.records) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Partial<CareRecord>;
    if (typeof r.id !== 'string' || !r.id.trim()) continue;
    if (!VALID_RECORD_TYPES.includes(r.type as RecordType)) continue;
    if (typeof r.date !== 'string' || !isValidISODate(r.date)) continue;
    if (typeof r.catId !== 'string') continue;

    const type = r.type as RecordType;
    const isAllValid = r.catId === ALL_CATS_ID && supportsAllCats(type);
    if (!isAllValid && !catIds.has(r.catId)) continue;

    const nextDate =
      typeof r.nextDate === 'string' &&
      isValidISODate(r.nextDate) &&
      diffCalendarDays(r.date, r.nextDate) >= 0
        ? r.nextDate
        : undefined;

    sanitizedRecords.push({
      id: r.id.trim(),
      catId: r.catId,
      type,
      date: r.date,
      nextDate,
      notes: typeof r.notes === 'string' && r.notes.trim() ? r.notes.trim() : undefined,
      cost:
        typeof r.cost === 'number' && Number.isFinite(r.cost) && r.cost >= 0
          ? Math.round(r.cost * 100) / 100
          : undefined,
      completed: Boolean(r.completed),
      completedAt: typeof r.completedAt === 'string' ? r.completedAt : undefined,
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
    });
  }

  return {
    valid: true,
    data: { cats: sanitizedCats, records: sanitizedRecords },
  };
}
