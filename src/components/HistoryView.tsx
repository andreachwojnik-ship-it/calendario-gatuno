import React, { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Search, Trash2 } from 'lucide-react';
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
  evaluateReminder,
  formatDateES,
  getTodayISO,
} from '../utils/careLogic';

interface HistoryViewProps {
  cats: CatProfile[];
  records: CareRecord[];
  onAddRecord: (type?: RecordType) => void;
  onEditRecord: (record: CareRecord) => void;
  onDeleteRecord: (record: CareRecord) => void;
  onMarkDone: (record: CareRecord, createFollowUp: boolean) => void;
  onSelectCat: (catId: string) => void;
}

export function HistoryView({
  cats,
  records,
  onAddRecord,
  onEditRecord,
  onDeleteRecord,
  onMarkDone,
  onSelectCat,
}: HistoryViewProps) {
  const [selectedType, setSelectedType] = useState<RecordType | 'all'>('all');
  const [catFilter, setCatFilter] = useState('all');
  const [query, setQuery] = useState('');

  const todayISO = getTodayISO();

  const catMap = useMemo(() => {
    const map = new Map<string, CatProfile>();
    for (const c of cats) map.set(c.id, c);
    return map;
  }, [cats]);

  const statsByType = useMemo(() => {
    const compute = (subset: CareRecord[]) => {
      let overdue = 0;
      let soon = 0;
      let upcoming = 0;
      for (const r of subset) {
        const info = evaluateReminder(r, todayISO, WARNING_DAYS);
        if (info.status === 'overdue') overdue += 1;
        else if (info.status === 'soon') soon += 1;
        else if (info.status === 'upcoming') upcoming += 1;
      }
      return { count: subset.length, overdue, soon, upcoming };
    };

    const stats: Record<
      RecordType | 'all',
      { count: number; overdue: number; soon: number; upcoming: number }
    > = {
      all: compute(records),
      control: compute(records.filter((r) => r.type === 'control')),
      vacuna: compute(records.filter((r) => r.type === 'vacuna')),
      peluqueria: compute(records.filter((r) => r.type === 'peluqueria')),
      alimento: compute(records.filter((r) => r.type === 'alimento')),
      piedras: compute(records.filter((r) => r.type === 'piedras')),
    };
    return stats;
  }, [records, todayISO]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return records
      .filter((r) => {
        if (selectedType !== 'all' && r.type !== selectedType) return false;
        if (catFilter !== 'all' && r.catId !== catFilter) return false;
        if (normalizedQuery) {
          const catName =
            r.catId === ALL_CATS_ID
              ? 'todos los gatos'
              : (catMap.get(r.catId)?.name ?? '').toLowerCase();
          const typeLabel = RECORD_TYPE_LABELS[r.type].toLowerCase();
          const notes = (r.notes ?? '').toLowerCase();
          if (
            !catName.includes(normalizedQuery) &&
            !typeLabel.includes(normalizedQuery) &&
            !notes.includes(normalizedQuery)
          ) {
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
  }, [records, selectedType, catFilter, query, catMap]);

  const visibleSummary = useMemo(() => {
    let overdue = 0;
    let soon = 0;
    let upcoming = 0;
    for (const r of filtered) {
      const info = evaluateReminder(r, todayISO, WARNING_DAYS);
      if (info.status === 'overdue') overdue += 1;
      else if (info.status === 'soon') soon += 1;
      else if (info.status === 'upcoming') upcoming += 1;
    }
    return { overdue, soon, upcoming };
  }, [filtered, todayISO]);

  const renderCardStatus = (info: {
    count: number;
    overdue: number;
    soon: number;
    upcoming: number;
  }) => {
    if (info.overdue > 0) {
      return (
        <p className="mt-0.5 text-xs font-semibold tabular-nums text-red-700">
          {info.overdue} {info.overdue === 1 ? 'vencido' : 'vencidos'}
        </p>
      );
    }
    if (info.soon > 0) {
      return (
        <p className="mt-0.5 text-xs font-semibold tabular-nums text-amber-800">
          {info.soon} en {WARNING_DAYS} días
        </p>
      );
    }
    if (info.upcoming > 0) {
      return (
        <p className="mt-0.5 text-xs tabular-nums text-emerald-700">
          {info.upcoming} {info.upcoming === 1 ? 'próximo' : 'próximos'}
        </p>
      );
    }
    return (
      <p className="mt-0.5 text-xs text-slate-500">
        {info.count === 0 ? 'Sin registros' : 'Al día'}
      </p>
    );
  };

  const activeTitle =
    selectedType === 'all' ? 'Todos los tipos' : RECORD_TYPE_LABELS[selectedType];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Tipos de cuidado
          </h1>
          <p className="mt-1 text-sm text-slate-800">
            Control veterinario, vacuna, peluquería, alimento y piedras sanitarias.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onAddRecord(selectedType === 'all' ? undefined : selectedType)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {selectedType === 'all' ? 'Nuevo registro' : `Agregar ${RECORD_TYPE_LABELS[selectedType]}`}
        </button>
      </div>

      {/* Visible category selector cards for every point from "Todos los tipos" */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" role="tablist" aria-label="Tipos de cuidado">
        <button
          type="button"
          role="tab"
          aria-selected={selectedType === 'all'}
          onClick={() => setSelectedType('all')}
          className={`rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
            selectedType === 'all'
              ? 'border-teal-700 bg-teal-50 ring-2 ring-teal-700/20'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <p className={`text-xs font-semibold ${selectedType === 'all' ? 'text-teal-900' : 'text-slate-900'}`}>
            Todos los tipos
          </p>
          <p className="mt-1.5 text-xl font-bold tabular-nums text-slate-900">
            {statsByType.all.count}
          </p>
          {renderCardStatus(statsByType.all)}
        </button>

        {RECORD_TYPES_LIST.map((item) => {
          const isSelected = selectedType === item.value;
          const info = statsByType[item.value];
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedType(item.value)}
              className={`rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                isSelected
                  ? 'border-teal-700 bg-teal-50 ring-2 ring-teal-700/20'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <p className={`text-xs font-semibold ${isSelected ? 'text-teal-900' : 'text-slate-900'}`}>
                {item.label}
              </p>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-slate-900">
                {info.count}
              </p>
              {renderCardStatus(info)}
            </button>
          );
        })}
      </div>

      {/* Search & cat filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Buscar en ${activeTitle.toLowerCase()}...`}
            aria-label="Buscar registros"
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700"
          />
        </div>

        <select
          aria-label="Filtrar por gato"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700"
        >
          <option value="all">Todos los gatos</option>
          <option value={ALL_CATS_ID}>Solo compras compartidas</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
          <p className="text-sm font-semibold text-slate-900 tabular-nums">
            {activeTitle} ({filtered.length})
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums">
            {visibleSummary.overdue > 0 && (
              <span className="font-semibold text-red-700">
                {visibleSummary.overdue} {visibleSummary.overdue === 1 ? 'vencido' : 'vencidos'}
              </span>
            )}
            {visibleSummary.overdue > 0 && visibleSummary.soon > 0 && (
              <span className="text-slate-300" aria-hidden="true">·</span>
            )}
            {visibleSummary.soon > 0 && (
              <span className="font-semibold text-amber-800">
                {visibleSummary.soon} {visibleSummary.soon === 1 ? 'próximo (7 días)' : 'próximos (7 días)'}
              </span>
            )}
            {visibleSummary.overdue === 0 && visibleSummary.soon === 0 && (
              <span className="text-slate-500">
                {visibleSummary.upcoming > 0
                  ? `${visibleSummary.upcoming} ${visibleSummary.upcoming === 1 ? 'recordatorio futuro' : 'recordatorios futuros'}`
                  : 'Sin recordatorios pendientes'}
              </span>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate-600">
              {records.length === 0
                ? 'Todavía no cargaste ningún registro.'
                : `No hay registros en "${activeTitle}" con estos filtros.`}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onAddRecord(selectedType === 'all' ? undefined : selectedType)}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
              >
                {selectedType === 'all'
                  ? 'Nuevo registro'
                  : `Agregar ${RECORD_TYPE_LABELS[selectedType]}`}
              </button>
              {(query || catFilter !== 'all' || selectedType !== 'all') && records.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setCatFilter('all');
                    setSelectedType('all');
                  }}
                  className="text-sm font-medium text-teal-800 underline underline-offset-2 hover:text-teal-900"
                >
                  Ver todos los tipos
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Fecha</th>
                  <th className="px-4 py-3">Gato</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Notas de visita / detalle</th>
                  <th className="px-4 py-3">Recordatorio</th>
                  <th className="px-5 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((rec) => {
                  const isAll = rec.catId === ALL_CATS_ID;
                  const catName = isAll
                    ? 'Todos los gatos'
                    : catMap.get(rec.catId)?.name ?? 'Gato eliminado';
                  const evalInfo = evaluateReminder(rec, todayISO, WARNING_DAYS);

                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-3.5 tabular-nums text-slate-900">
                        {formatDateES(rec.date)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        {isAll ? (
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
                      <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900">
                        {RECORD_TYPE_LABELS[rec.type]}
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
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {rec.nextDate && !rec.completed && (
                            <button
                              type="button"
                              onClick={() => onMarkDone(rec, false)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-emerald-700 transition-colors hover:bg-emerald-50"
                              title="Marcar realizado"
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
    </div>
  );
}
