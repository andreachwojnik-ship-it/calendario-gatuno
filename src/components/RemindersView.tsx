import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  Pencil,
  Plus,
  RotateCcw,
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
  evaluateReminder,
  formatDateES,
  formatPesos,
  getTodayISO,
} from '../utils/careLogic';

type StatusFilter = 'all' | 'overdue' | 'soon' | 'upcoming';

interface RemindersViewProps {
  cats: CatProfile[];
  records: CareRecord[];
  onAddCat: () => void;
  onAddRecord: () => void;
  onEditRecord: (record: CareRecord) => void;
  onDeleteRecord: (record: CareRecord) => void;
  onMarkDone: (record: CareRecord, createFollowUp: boolean) => void;
  onSelectCat: (catId: string) => void;
}

export function RemindersView({
  cats,
  records,
  onAddCat,
  onAddRecord,
  onEditRecord,
  onDeleteRecord,
  onMarkDone,
  onSelectCat,
}: RemindersViewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [typeFilter, setTypeFilter] = useState<RecordType | 'all'>('all');
  const [catFilter, setCatFilter] = useState<string>('all');

  const todayISO = getTodayISO();

  const catMap = useMemo(() => {
    const map = new Map<string, CatProfile>();
    for (const c of cats) map.set(c.id, c);
    return map;
  }, [cats]);

  const evaluatedPending = useMemo(() => {
    return records
      .filter((r) => Boolean(r.nextDate) && !r.completed)
      .map((record) => ({
        record,
        evalInfo: evaluateReminder(record, todayISO, WARNING_DAYS),
      }))
      .filter((item) => item.evalInfo.status !== 'none' && item.evalInfo.status !== 'completed')
      .sort((a, b) => (a.record.nextDate ?? '').localeCompare(b.record.nextDate ?? ''));
  }, [records, todayISO]);

  const counts = useMemo(() => {
    let overdue = 0;
    let soon = 0;
    let upcoming = 0;
    for (const item of evaluatedPending) {
      if (item.evalInfo.status === 'overdue') overdue += 1;
      else if (item.evalInfo.status === 'soon') soon += 1;
      else if (item.evalInfo.status === 'upcoming') upcoming += 1;
    }
    return { overdue, soon, upcoming };
  }, [evaluatedPending]);

  const filtered = useMemo(() => {
    return evaluatedPending.filter(({ record, evalInfo }) => {
      if (statusFilter !== 'all' && evalInfo.status !== statusFilter) return false;
      if (typeFilter !== 'all' && record.type !== typeFilter) return false;
      if (catFilter !== 'all' && record.catId !== catFilter) return false;
      return true;
    });
  }, [evaluatedPending, statusFilter, typeFilter, catFilter]);

  const overdueList = filtered.filter((i) => i.evalInfo.status === 'overdue');
  const soonList = filtered.filter((i) => i.evalInfo.status === 'soon');
  const upcomingList = filtered.filter((i) => i.evalInfo.status === 'upcoming');

  const getCatLabel = (catId: string) => {
    if (catId === ALL_CATS_ID) return 'Todos los gatos';
    return catMap.get(catId)?.name ?? 'Gato eliminado';
  };

  const renderSection = (
    title: string,
    subtitle: string,
    items: typeof filtered,
    tone: 'overdue' | 'soon' | 'upcoming'
  ) => {
    if (items.length === 0) return null;

    const containerStyles =
      tone === 'overdue'
        ? 'border-red-200 bg-red-50/60'
        : tone === 'soon'
        ? 'border-amber-200 bg-amber-50/70'
        : 'border-slate-200 bg-white';

    const dividerStyles =
      tone === 'overdue'
        ? 'divide-red-200/80'
        : tone === 'soon'
        ? 'divide-amber-200/80'
        : 'divide-slate-200';

    const headingStyles =
      tone === 'overdue'
        ? 'text-red-800'
        : tone === 'soon'
        ? 'text-amber-900'
        : 'text-slate-900';

    const statusTextStyles =
      tone === 'overdue'
        ? 'text-red-700'
        : tone === 'soon'
        ? 'text-amber-800'
        : 'text-emerald-700';

    return (
      <section className="space-y-2.5" aria-label={title}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2">
            {tone === 'overdue' && <AlertCircle className="h-4 w-4 text-red-600" aria-hidden="true" />}
            {tone === 'soon' && <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />}
            {tone === 'upcoming' && <Calendar className="h-4 w-4 text-slate-500" aria-hidden="true" />}
            <h2 className={`text-base font-semibold ${headingStyles}`}>
              {title} <span className="tabular-nums font-normal opacity-80">({items.length})</span>
            </h2>
          </div>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>

        <div className={`overflow-hidden rounded-xl border ${containerStyles}`}>
          <ul className={`divide-y ${dividerStyles}`}>
            {items.map(({ record, evalInfo }) => {
              const isAll = record.catId === ALL_CATS_ID;
              const catName = getCatLabel(record.catId);

              return (
                <li
                  key={record.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-sm font-semibold text-slate-900">
                        {RECORD_TYPE_LABELS[record.type]}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      {isAll ? (
                        <span className="text-sm font-medium text-slate-700">{catName}</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectCat(record.catId)}
                          className="text-sm font-medium text-teal-800 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                        >
                          {catName}
                        </button>
                      )}
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className={`text-sm font-semibold tabular-nums ${statusTextStyles}`}>
                        {evalInfo.detail}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 tabular-nums">
                      <span>Próxima fecha: {formatDateES(record.nextDate)}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span>Última vez: {formatDateES(record.date)}</span>
                      {record.cost !== undefined && (
                        <>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span>Último costo: {formatPesos(record.cost)}</span>
                        </>
                      )}
                    </div>

                    {record.notes && (
                      <p className="text-sm text-slate-700">{record.notes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMarkDone(record, false)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
                      title="Marcar este recordatorio como realizado"
                    >
                      <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      Realizado
                    </button>
                    <button
                      type="button"
                      onClick={() => onMarkDone(record, true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
                      title="Marcar como realizado y cargar la nueva visita o compra"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Realizado y renovar
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditRecord(record)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-500 transition-colors hover:border-slate-200 hover:bg-white hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                      aria-label="Editar registro"
                      title="Editar"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(record)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-500 transition-colors hover:border-red-200 hover:bg-white hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                      aria-label="Eliminar registro"
                      title="Eliminar"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Resumen de recordatorios
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Hoy es {formatDateES(todayISO)}. Los eventos atrasados se muestran en rojo y los próximos {WARNING_DAYS} días en amarillo.
          </p>
        </div>
        {cats.length === 0 && (
          <button
            type="button"
            onClick={onAddCat}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0 sm:self-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Agregar gato
          </button>
        )}
      </div>

      {/* 4-column metric strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'overdue' ? 'all' : 'overdue')}
          className={`rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
            counts.overdue > 0
              ? 'border-red-200 bg-red-50/70 hover:bg-red-50'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          } ${statusFilter === 'overdue' ? 'ring-2 ring-red-600/30' : ''}`}
        >
          <p className={`text-xs font-medium ${counts.overdue > 0 ? 'text-red-800' : 'text-slate-500'}`}>
            Vencidos
          </p>
          <p
            className={`mt-1 text-3xl font-bold tabular-nums ${
              counts.overdue > 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {counts.overdue}
          </p>
          <p className="mt-1 text-xs text-slate-500">Requieren atención</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'soon' ? 'all' : 'soon')}
          className={`rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
            counts.soon > 0
              ? 'border-amber-200 bg-amber-50/80 hover:bg-amber-50'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          } ${statusFilter === 'soon' ? 'ring-2 ring-amber-600/30' : ''}`}
        >
          <p className={`text-xs font-medium ${counts.soon > 0 ? 'text-amber-900' : 'text-slate-500'}`}>
            Próximos {WARNING_DAYS} días
          </p>
          <p
            className={`mt-1 text-3xl font-bold tabular-nums ${
              counts.soon > 0 ? 'text-amber-800' : 'text-slate-900'
            }`}
          >
            {counts.soon}
          </p>
          <p className="mt-1 text-xs text-slate-500">Incluye los de hoy</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'upcoming' ? 'all' : 'upcoming')}
          className={`rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
            statusFilter === 'upcoming' ? 'ring-2 ring-teal-700/30' : ''
          }`}
        >
          <p className="text-xs font-medium text-slate-500">Más adelante</p>
          <p className="mt-1 text-3xl font-bold tabular-nums text-slate-900">{counts.upcoming}</p>
          <p className="mt-1 text-xs text-slate-500">En más de {WARNING_DAYS} días</p>
        </button>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Gatos registrados</p>
          <p className="mt-1 text-3xl font-bold tabular-nums text-slate-900">{cats.length}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {records.length} {records.length === 1 ? 'registro total' : 'registros totales'}
          </p>
        </div>
      </div>

      {/* Filters toolbar */}
      {evaluatedPending.length > 0 && (
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                { key: 'all', label: 'Todos' },
                { key: 'overdue', label: 'Vencidos' },
                { key: 'soon', label: `Próximos ${WARNING_DAYS} días` },
                { key: 'upcoming', label: 'Más adelante' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                  statusFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filtrar por tipo de evento"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as RecordType | 'all')}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700"
            >
              <option value="all">Todos los tipos</option>
              {RECORD_TYPES_LIST.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por gato"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700"
            >
              <option value="all">Todos (individual y compartido)</option>
              <option value={ALL_CATS_ID}>Solo "Todos los gatos"</option>
              {cats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Empty states or prioritized lists */}
      {cats.length === 0 && records.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <h2 className="text-lg font-semibold text-slate-900">Empezá a organizar a tus gatos</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            Agregá la ficha de tu primer gato y cargá sus controles, vacunas, peluquería, alimento o piedras sanitarias con su próxima fecha para recibir alertas aquí.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onAddCat}
              className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
            >
              Agregar mi primer gato
            </button>
            <button
              type="button"
              onClick={onAddRecord}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
            >
              Cargar compra compartida
            </button>
          </div>
        </div>
      ) : evaluatedPending.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <h2 className="text-base font-semibold text-slate-900">No tenés recordatorios pendientes</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            Estás al día. Cuando cargues un registro con una "próxima fecha", aparecerá automáticamente acá.
          </p>
          <button
            type="button"
            onClick={onAddRecord}
            className="mt-5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
          >
            Cargar nuevo registro
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center">
          <p className="text-sm text-slate-600">
            No hay recordatorios que coincidan con los filtros elegidos.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setTypeFilter('all');
              setCatFilter('all');
            }}
            className="mt-3 text-sm font-medium text-teal-800 underline underline-offset-2 hover:text-teal-900"
          >
            Limpiar filtros
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {renderSection(
            'Vencidos',
            'Fecha anterior a hoy',
            overdueList,
            'overdue'
          )}
          {renderSection(
            `Vencen en los próximos ${WARNING_DAYS} días`,
            'Desde hoy hasta dentro de una semana',
            soonList,
            'soon'
          )}
          {renderSection(
            'Más adelante',
            `En más de ${WARNING_DAYS} días`,
            upcomingList,
            'upcoming'
          )}
        </div>
      )}
    </div>
  );
}
