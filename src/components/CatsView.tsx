import React, { useMemo, useState } from 'react';
import {
  Check,
  Pencil,
  Plus,
  Printer,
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
  formatPesos,
  formatWeight,
  getTodayISO,
  sumRecordCosts,
} from '../utils/careLogic';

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

  const todayISO = getTodayISO();

  const activeCat = useMemo(() => {
    if (cats.length === 0) return null;
    return cats.find((c) => c.id === selectedCatId) ?? cats[0];
  }, [cats, selectedCatId]);

  const recordCountByCat = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of records) {
      if (r.catId !== ALL_CATS_ID) {
        counts.set(r.catId, (counts.get(r.catId) ?? 0) + 1);
      }
    }
    return counts;
  }, [records]);

  const catRecords = useMemo(() => {
    if (!activeCat) return [];
    return records
      .filter((r) => {
        const matchesCat = r.catId === activeCat.id || (includeShared && r.catId === ALL_CATS_ID);
        if (!matchesCat) return false;
        if (typeFilter !== 'all' && r.type !== typeFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const dateCmp = b.date.localeCompare(a.date);
        if (dateCmp !== 0) return dateCmp;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [activeCat, records, typeFilter, includeShared]);

  const totalCost = useMemo(() => sumRecordCosts(catRecords), [catRecords]);

  if (cats.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Mis gatos
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Llevá la ficha y la historia clínica completa de cada uno.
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
            Mis gatos
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Seleccioná un gato para consultar o imprimir su historia clínica.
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
        {/* Cat selector sidebar */}
        <aside className="no-print lg:col-span-3" aria-label="Lista de gatos">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <ul className="divide-y divide-slate-200">
              {cats.map((cat) => {
                const isSelected = activeCat?.id === cat.id;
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
                        <span className={`truncate text-sm font-semibold ${isSelected ? 'text-teal-900' : 'text-slate-900'}`}>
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

        {/* Active cat clinical profile */}
        {activeCat && (
          <section className="space-y-6 lg:col-span-9">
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

            {/* Clinical history filters */}
            <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setTypeFilter('all')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    typeFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Todos
                </button>
                {RECORD_TYPES_LIST.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setTypeFilter(t.value)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      typeFilter === t.value
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 shrink-0">
                <input
                  type="checkbox"
                  checked={includeShared}
                  onChange={(e) => setIncludeShared(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <span>Incluir compras compartidas</span>
              </label>
            </div>

            {/* History table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Historial ({catRecords.length})
                </h3>
                {totalCost > 0 && (
                  <p className="text-xs text-slate-600 tabular-nums">
                    Total en esta vista:{' '}
                    <span className="font-semibold text-slate-900">{formatPesos(totalCost)}</span>
                  </p>
                )}
              </div>

              {catRecords.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <p className="text-sm text-slate-600">
                    No hay registros cargados con este filtro para {activeCat.name}.
                  </p>
                  <button
                    type="button"
                    onClick={() => onAddRecordForCat(activeCat.id)}
                    className="no-print mt-3 text-sm font-medium text-teal-800 underline underline-offset-2 hover:text-teal-900"
                  >
                    Agregar el primer registro
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                        <th className="px-5 py-3">Fecha</th>
                        <th className="px-4 py-3">Evento</th>
                        <th className="px-4 py-3">Notas</th>
                        <th className="px-4 py-3">Próxima vez</th>
                        <th className="px-4 py-3 text-right">Costo</th>
                        <th className="no-print px-5 py-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {catRecords.map((rec) => {
                        const evalInfo = evaluateReminder(rec, todayISO, WARNING_DAYS);
                        const isShared = rec.catId === ALL_CATS_ID;
                        return (
                          <tr key={rec.id} className="hover:bg-slate-50/70">
                            <td className="whitespace-nowrap px-5 py-3.5 tabular-nums text-slate-900">
                              {formatDateES(rec.date)}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="font-medium text-slate-900">
                                {RECORD_TYPE_LABELS[rec.type]}
                              </span>
                              {isShared && (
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
                            <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-slate-800">
                              {formatPesos(rec.cost)}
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
        )}
      </div>
    </div>
  );
}
