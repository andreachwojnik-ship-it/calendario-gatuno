import React, { useMemo, useState } from 'react';
import { Check, Pencil, Search, Trash2 } from 'lucide-react';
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
  formatPesos,
  getTodayISO,
  sumRecordCosts,
} from '../utils/careLogic';

interface HistoryViewProps {
  cats: CatProfile[];
  records: CareRecord[];
  onAddRecord: () => void;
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
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<RecordType | 'all'>('all');

  const todayISO = getTodayISO();

  const catMap = useMemo(() => {
    const map = new Map<string, CatProfile>();
    for (const c of cats) map.set(c.id, c);
    return map;
  }, [cats]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return records
      .filter((r) => {
        if (catFilter !== 'all' && r.catId !== catFilter) return false;
        if (typeFilter !== 'all' && r.type !== typeFilter) return false;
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
  }, [records, catFilter, typeFilter, query, catMap]);

  const totalCost = useMemo(() => sumRecordCosts(filtered), [filtered]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Historial general
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Todos los controles, vacunas, peluquerías y compras de alimento y piedras sanitarias.
        </p>
      </div>

      {/* Search & filters */}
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
            placeholder="Buscar por nota, vacuna, marca o gato..."
            aria-label="Buscar en el historial"
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700"
          />
        </div>

        <select
          aria-label="Filtrar por gato"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700"
        >
          <option value="all">Todos los gatos y fichas</option>
          <option value={ALL_CATS_ID}>Solo compras compartidas</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por tipo de evento"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as RecordType | 'all')}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700"
        >
          <option value="all">Todos los tipos</option>
          {RECORD_TYPES_LIST.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
          <p className="text-sm font-semibold text-slate-900 tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'registro' : 'registros'}
          </p>
          <p className="text-xs text-slate-600 tabular-nums">
            Total gastado en la vista:{' '}
            <span className="font-semibold text-slate-900">{formatPesos(totalCost)}</span>
          </p>
        </div>

        {records.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm text-slate-600">Todavía no cargaste ningún registro.</p>
            <button
              type="button"
              onClick={onAddRecord}
              className="mt-4 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
            >
              Nuevo registro
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm text-slate-600">No encontramos registros con esa búsqueda.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCatFilter('all');
                setTypeFilter('all');
              }}
              className="mt-3 text-sm font-medium text-teal-800 underline underline-offset-2 hover:text-teal-900"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Fecha</th>
                  <th className="px-4 py-3">Gato</th>
                  <th className="px-4 py-3">Evento</th>
                  <th className="px-4 py-3">Notas</th>
                  <th className="px-4 py-3">Recordatorio</th>
                  <th className="px-4 py-3 text-right">Costo</th>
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
                      <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-slate-800">
                        {formatPesos(rec.cost)}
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
