import React, { useMemo, useState } from 'react';
import {
  Check,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ALL_CATS_ID,
  CareRecord,
  CatProfile,
  RECORD_TYPE_LABELS,
  RECORD_TYPES_LIST,
  RecordType,
  WARNING_DAYS,
} from '../types';
import {
  calculateCatAge,
  evaluateReminder,
  formatDateES,
  formatWeight,
  getTodayISO,
} from '../utils/careLogic';

export const ALL_OVERVIEW_ID = 'ALL_OVERVIEW';

interface CatsViewProps {
  cats: CatProfile[];
  records: CareRecord[];
  selectedCatId: string | null;
  onSelectCat: (catId: string) => void;
  onAddCat: () => void;
  onEditCat: (cat: CatProfile) => void;
  onDeleteCat: (cat: CatProfile) => void;
  onAddRecordForCat: (catId: string) => void;
  onEditRecord: (record: CareRecord) => void;
  onDeleteRecord: (record: CareRecord) => void;
  onMarkDone: (record: CareRecord, createFollowUp: boolean) => void;
}

export function CatsView({
  cats,
  records,
  selectedCatId,
  onSelectCat,
  onAddCat,
  onEditCat,
  onDeleteCat,
  onAddRecordForCat,
  onEditRecord,
  onDeleteRecord,
  onMarkDone,
}: CatsViewProps) {
  const [typeFilter, setTypeFilter] = useState<RecordType | 'all'>('all');
  const [includeShared, setIncludeShared] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const todayISO = getTodayISO();

  const catMap = useMemo(() => {
    const map = new Map<string, CatProfile>();
    for (const c of cats) map.set(c.id, c);
    return map;
  }, [cats]);

  // Selection mode: ALL_OVERVIEW (todos los gatos y fichas), ALL_CATS_ID (solo compras compartidas), or a specific cat id
  const currentSelection = useMemo(() => {
    if (selectedCatId === ALL_OVERVIEW_ID || selectedCatId === ALL_CATS_ID) {
      return selectedCatId;
    }
    if (selectedCatId && cats.some((c) => c.id === selectedCatId)) {
      return selectedCatId;
    }
    return ALL_OVERVIEW_ID;
  }, [selectedCatId, cats]);

  const activeCat = useMemo(() => {
    if (currentSelection === ALL_OVERVIEW_ID || currentSelection === ALL_CATS_ID) return null;
    return cats.find((c) => c.id === currentSelection) ?? null;
  }, [cats, currentSelection]);

  const recordCountByCat = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of records) {
      counts.set(r.catId, (counts.get(r.catId) ?? 0) + 1);
    }
    return counts;
  }, [records]);

  const sharedCount = recordCountByCat.get(ALL_CATS_ID) ?? 0;

  const visibleRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records
      .filter((r) => {
        if (currentSelection === ALL_CATS_ID) {
          if (r.catId !== ALL_CATS_ID) return false;
        } else if (activeCat) {
          const matchesCat = r.catId === activeCat.id || (includeShared && r.catId === ALL_CATS_ID);
          if (!matchesCat) return false;
        }
        if (typeFilter !== 'all' && r.type !== typeFilter) return false;
        if (q) {
          const catName =
            r.catId === ALL_CATS_ID
              ? 'todos los gatos compras compartidas'
              : (catMap.get(r.catId)?.name ?? '').toLowerCase();
          const typeLabel = RECORD_TYPE_LABELS[r.type].toLowerCase();
          const notes = (r.notes ?? '').toLowerCase();
          if (!catName.includes(q) && !typeLabel.includes(q) && !notes.includes(q)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        const dateCmp = b.date.localeCompare(a.date);
        if (dateCmp !== 0) return dateCmp;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [records, currentSelection, activeCat, includeShared, typeFilter, searchQuery, catMap]);

  const reminderSummary = useMemo(() => {
    let overdue = 0;
    let soon = 0;
    let upcoming = 0;
    for (const r of visibleRecords) {
      const info = evaluateReminder(r, todayISO, WARNING_DAYS);
      if (info.status === 'overdue') overdue += 1;
      else if (info.status === 'soon') soon += 1;
      else if (info.status === 'upcoming') upcoming += 1;
    }
    return { overdue, soon, upcoming };
  }, [visibleRecords, todayISO]);

  if (cats.length === 0 && records.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Todos los gatos, fichas e historial
            </h1>
            <p className="mt-1 text-sm text-slate-800">
              Consultá las fichas individuales, compras compartidas y el historial completo en un solo lugar.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddCat}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Agregar gato
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <h2 className="text-lg font-semibold text-slate-900">Todavía no cargaste ningún gato</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Creá una ficha con el nombre, fecha de nacimiento o edad aproximada, peso, sexo y notas generales (como alergias o número de chip).
          </p>
          <button
            type="button"
            onClick={onAddCat}
            className="mt-6 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
          >
            Agregar mi primer gato
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Todos los gatos, fichas e historial
          </h1>
          <p className="mt-1 text-sm text-slate-800">
            Elegí ver todos los gatos juntos, solo las compras compartidas o la ficha clínica de cada uno.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddCat}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Agregar gato
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar: Todos los gatos y fichas + Compras compartidas + each cat */}
        <aside className="no-print lg:col-span-3" aria-label="Selector de gatos y fichas">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <ul className="divide-y divide-slate-200">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCat(ALL_OVERVIEW_ID)}
                  aria-current={currentSelection === ALL_OVERVIEW_ID ? 'true' : undefined}
                  className={`w-full px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-teal-700 ${
                    currentSelection === ALL_OVERVIEW_ID
                      ? 'bg-teal-50 text-teal-950'
                      : 'bg-white text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`truncate text-sm font-semibold ${
                        currentSelection === ALL_OVERVIEW_ID ? 'text-teal-900' : 'text-slate-900'
                      }`}
                    >
                      Todos los gatos y fichas
                    </span>
                    <span className="text-xs tabular-nums text-slate-500 shrink-0">
                      {records.length} {records.length === 1 ? 'reg.' : 'regs.'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    {cats.length} {cats.length === 1 ? 'ficha' : 'fichas'} · Historial completo
                  </p>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => onSelectCat(ALL_CATS_ID)}
                  aria-current={currentSelection === ALL_CATS_ID ? 'true' : undefined}
                  className={`w-full px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-teal-700 ${
                    currentSelection === ALL_CATS_ID
                      ? 'bg-teal-50 text-teal-950'
                      : 'bg-white text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`truncate text-sm font-medium ${
                        currentSelection === ALL_CATS_ID ? 'text-teal-900 font-semibold' : 'text-slate-800'
                      }`}
                    >
                      Solo compras compartidas
                    </span>
                    <span className="text-xs tabular-nums text-slate-500 shrink-0">
                      {sharedCount} reg.
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">Alimento y piedras sanitarias</p>
                </button>
              </li>

              {cats.map((cat) => {
                const isSelected = currentSelection === cat.id;
                const count = recordCountByCat.get(cat.id) ?? 0;
                const ageText = calculateCatAge(cat.birthDate, cat.approxAge, todayISO);
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => onSelectCat(cat.id)}
                      aria-current={isSelected ? 'true' : undefined}
                      className={`w-full px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-teal-700 ${
                        isSelected ? 'bg-teal-50 text-teal-950' : 'bg-white text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`truncate text-sm font-semibold ${
                            isSelected ? 'text-teal-900' : 'text-slate-900'
                          }`}
                        >
                          {cat.name}
                        </span>
                        <span className="text-xs tabular-nums text-slate-500 shrink-0">
                          {count} {count === 1 ? 'reg.' : 'regs.'}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {ageText}
                        {cat.weightKg !== undefined ? ` · ${formatWeight(cat.weightKg)}` : ''}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        {/* Right content */}
        <section className="space-y-6 lg:col-span-9">
          {/* Mode 1: All cats overview (fichas grid) */}
          {currentSelection === ALL_OVERVIEW_ID && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Fichas ({cats.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tocá cualquier gato para abrir o imprimir su historia clínica individual.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onAddCat}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Agregar gato
                </button>
              </div>

              {cats.length === 0 ? (
                <p className="pt-4 text-sm text-slate-600">
                  Aún no agregaste fichas individuales. Solo tenés compras compartidas registradas.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-200">
                  {cats.map((cat) => {
                    const count = recordCountByCat.get(cat.id) ?? 0;
                    return (
                      <div
                        key={cat.id}
                        className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onSelectCat(cat.id)}
                            className="text-base font-semibold text-teal-800 underline-offset-2 hover:underline"
                          >
                            {cat.name}
                          </button>
                          <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                            {calculateCatAge(cat.birthDate, cat.approxAge, todayISO)}
                            <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                            {formatWeight(cat.weightKg)}
                            <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                            {cat.sex}
                            <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                            {count} {count === 1 ? 'registro' : 'registros'}
                          </p>
                          {cat.notes && (
                            <p className="mt-1 truncate text-xs text-slate-500">{cat.notes}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSelectCat(cat.id)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                          >
                            Ver ficha
                          </button>
                          <button
                            type="button"
                            onClick={() => onAddRecordForCat(cat.id)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-50 whitespace-nowrap"
                          >
                            + Registro
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Mode 2: Shared purchases header */}
          {currentSelection === ALL_CATS_ID && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Compras compartidas</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Registros de alimento y piedras sanitarias cargados para «Todos los gatos».
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onAddRecordForCat(ALL_OVERVIEW_ID)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Nuevo registro
                </button>
              </div>
            </div>
          )}

          {/* Mode 3: Individual cat clinical profile */}
          {activeCat && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">{activeCat.name}</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Historia clínica y cuidados · Actualizado al {formatDateES(todayISO)}
                  </p>
                </div>
                <div className="no-print flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAddRecordForCat(activeCat.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Agregar registro
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditCat(activeCat)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    Imprimir
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCat(activeCat)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                    aria-label={`Eliminar a ${activeCat.name}`}
                    title="Eliminar gato"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-slate-500">Edad</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                    {calculateCatAge(activeCat.birthDate, activeCat.approxAge, todayISO)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Nacimiento</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">
                    {activeCat.birthDate ? formatDateES(activeCat.birthDate) : 'Sin registrar'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Peso</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">
                    {formatWeight(activeCat.weightKg)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Sexo</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-slate-900">{activeCat.sex}</dd>
                </div>
              </dl>

              {activeCat.notes && (
                <div className="mt-5 border-t border-slate-200 pt-4">
                  <p className="text-xs text-slate-500">Notas generales</p>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                    {activeCat.notes}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Search & quick filter controls */}
          <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar en el historial por nota, vacuna, marca o gato..."
                aria-label="Buscar en el historial"
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700"
              />
            </div>

            <select
              aria-label="Filtrar por tipo de evento"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as RecordType | 'all')}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700"
            >
              <option value="all">Todos los tipos</option>
              {RECORD_TYPES_LIST.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>

            {activeCat && (
              <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-white/85 px-3 py-2 text-xs font-medium text-slate-800 shrink-0">
                <input
                  type="checkbox"
                  checked={includeShared}
                  onChange={(e) => setIncludeShared(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <span>Incluir compartidas</span>
              </label>
            )}
          </div>

          {/* History table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-900 tabular-nums">
                {activeCat
                  ? `Historial de ${activeCat.name} (${visibleRecords.length})`
                  : currentSelection === ALL_CATS_ID
                  ? `Historial compartido (${visibleRecords.length})`
                  : `Historial general (${visibleRecords.length})`}
              </h3>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums">
                {reminderSummary.overdue > 0 && (
                  <span className="font-semibold text-red-700">
                    {reminderSummary.overdue} {reminderSummary.overdue === 1 ? 'vencido' : 'vencidos'}
                  </span>
                )}
                {reminderSummary.overdue > 0 && reminderSummary.soon > 0 && (
                  <span className="text-slate-300" aria-hidden="true">·</span>
                )}
                {reminderSummary.soon > 0 && (
                  <span className="font-semibold text-amber-800">
                    {reminderSummary.soon} {reminderSummary.soon === 1 ? 'próximo (7 días)' : 'próximos (7 días)'}
                  </span>
                )}
                {reminderSummary.overdue === 0 && reminderSummary.soon === 0 && (
                  <span className="text-slate-500">
                    {reminderSummary.upcoming > 0
                      ? `${reminderSummary.upcoming} ${reminderSummary.upcoming === 1 ? 'recordatorio futuro' : 'recordatorios futuros'}`
                      : 'Sin recordatorios pendientes'}
                  </span>
                )}
              </div>
            </div>

            {visibleRecords.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm text-slate-600">
                  No hay registros cargados con este filtro.
                </p>
                {searchQuery || typeFilter !== 'all' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setTypeFilter('all');
                    }}
                    className="no-print mt-3 text-sm font-medium text-teal-800 underline underline-offset-2 hover:text-teal-900"
                  >
                    Limpiar filtros
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onAddRecordForCat(activeCat ? activeCat.id : ALL_OVERVIEW_ID)
                    }
                    className="no-print mt-3 text-sm font-medium text-teal-800 underline underline-offset-2 hover:text-teal-900"
                  >
                    Agregar el primer registro
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[660px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="px-5 py-3">Fecha</th>
                      {!activeCat && <th className="px-4 py-3">Gato</th>}
                      <th className="px-4 py-3">Evento</th>
                      <th className="px-4 py-3">Notas de visita / detalle</th>
                      <th className="px-4 py-3">Próxima vez</th>
                      <th className="no-print px-5 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {visibleRecords.map((rec) => {
                      const evalInfo = evaluateReminder(rec, todayISO, WARNING_DAYS);
                      const isShared = rec.catId === ALL_CATS_ID;
                      const catName = isShared
                        ? 'Todos los gatos'
                        : catMap.get(rec.catId)?.name ?? 'Gato eliminado';
                      return (
                        <tr key={rec.id} className="hover:bg-slate-50/70">
                          <td className="whitespace-nowrap px-5 py-3.5 tabular-nums text-slate-900">
                            {formatDateES(rec.date)}
                          </td>
                          {!activeCat && (
                            <td className="whitespace-nowrap px-4 py-3.5">
                              {isShared ? (
                                <span className="text-slate-700">{catName}</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onSelectCat(rec.catId)}
                                  className="font-medium text-teal-800 underline-offset-2 hover:underline"
                                >
                                  {catName}
                                </button>
                              )}
                            </td>
                          )}
                          <td className="px-4 py-3.5">
                            <span className="font-medium text-slate-900">
                              {RECORD_TYPE_LABELS[rec.type]}
                            </span>
                            {activeCat && isShared && (
                              <span className="block text-xs text-slate-500">Todos los gatos</span>
                            )}
                          </td>
                          <td className="max-w-xs px-4 py-3.5 text-slate-600">
                            {rec.notes ? rec.notes : <span className="text-slate-400">—</span>}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 tabular-nums">
                            {rec.nextDate ? (
                              <div>
                                <span className="text-slate-800">{formatDateES(rec.nextDate)}</span>
                                <span
                                  className={`block text-xs font-medium ${
                                    evalInfo.status === 'overdue'
                                      ? 'text-red-700'
                                      : evalInfo.status === 'soon'
                                      ? 'text-amber-800'
                                      : evalInfo.status === 'completed'
                                      ? 'text-slate-500'
                                      : 'text-emerald-700'
                                  }`}
                                >
                                  {evalInfo.status === 'completed' ? 'Realizado' : evalInfo.detail}
                                </span>
                              </div>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="no-print whitespace-nowrap px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              {rec.nextDate && !rec.completed && (
                                <button
                                  type="button"
                                  onClick={() => onMarkDone(rec, false)}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-emerald-700 transition-colors hover:bg-emerald-50"
                                  title="Marcar recordatorio realizado"
                                  aria-label="Marcar realizado"
                                >
                                  <Check className="h-4 w-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onEditRecord(rec)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                                title="Editar"
                                aria-label="Editar registro"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteRecord(rec)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                                title="Eliminar"
                                aria-label="Eliminar registro"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
