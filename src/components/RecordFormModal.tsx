import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  ALL_CATS_ID,
  CareRecord,
  CatProfile,
  RECORD_TYPES_LIST,
  RecordType,
} from '../types';
import {
  getTodayISO,
  RecordFormInput,
  supportsAllCats,
  validateRecordInput,
} from '../utils/careLogic';

export interface RecordPrefill {
  catId?: string;
  type?: RecordType;
  date?: string;
  notes?: string;
  titleHint?: string;
}

interface RecordFormModalProps {
  isOpen: boolean;
  cats: CatProfile[];
  editingRecord: CareRecord | null;
  prefill: RecordPrefill | null;
  onClose: () => void;
  onSave: (data: Omit<CareRecord, 'id' | 'createdAt'>, editingId?: string) => void;
  onRequestAddCat: () => void;
}

export function RecordFormModal({
  isOpen,
  cats,
  editingRecord,
  prefill,
  onClose,
  onSave,
  onRequestAddCat,
}: RecordFormModalProps) {
  const [form, setForm] = useState<RecordFormInput>({
    catId: '',
    type: 'control',
    date: getTodayISO(),
    nextDate: '',
    notes: '',
    cost: '',
    completed: false,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof RecordFormInput, string>>>({});

  useEffect(() => {
    if (!isOpen) return;
    const today = getTodayISO();

    if (editingRecord) {
      setForm({
        catId: editingRecord.catId,
        type: editingRecord.type,
        date: editingRecord.date,
        nextDate: editingRecord.nextDate ?? '',
        notes: editingRecord.notes ?? '',
        cost: editingRecord.cost !== undefined ? String(editingRecord.cost) : '',
        completed: editingRecord.completed,
      });
    } else {
      const initialType: RecordType = prefill?.type ?? (cats.length === 0 ? 'alimento' : 'control');
      const allowAll = supportsAllCats(initialType);
      const defaultCatId =
        prefill?.catId ??
        (cats.length > 0 ? cats[0].id : allowAll ? ALL_CATS_ID : '');

      setForm({
        catId: defaultCatId,
        type: initialType,
        date: prefill?.date ?? today,
        nextDate: '',
        notes: prefill?.notes ?? '',
        cost: '',
        completed: false,
      });
    }
    setErrors({});
  }, [isOpen, editingRecord, prefill, cats]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const allowAll = supportsAllCats(form.type);
  const needsCatFirst = cats.length === 0 && !allowAll;

  const handleTypeChange = (nextType: RecordType) => {
    const nextAllowsAll = supportsAllCats(nextType);
    let nextCatId = form.catId;

    if (!nextAllowsAll && nextCatId === ALL_CATS_ID) {
      nextCatId = cats.length > 0 ? cats[0].id : '';
    } else if (nextAllowsAll && !nextCatId && cats.length === 0) {
      nextCatId = ALL_CATS_ID;
    }

    setForm({ ...form, type: nextType, catId: nextCatId });
    if (errors.catId || errors.type) {
      setErrors({ ...errors, catId: undefined, type: undefined });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateRecordInput(form, cats);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }

    onSave(
      {
        catId: form.catId,
        type: form.type,
        date: form.date,
        nextDate: form.nextDate.trim() || undefined,
        notes: form.notes.trim() || undefined,
        cost: result.parsedCost,
        completed: form.nextDate.trim() ? form.completed : false,
        completedAt:
          form.nextDate.trim() && form.completed
            ? editingRecord?.completedAt ?? new Date().toISOString()
            : undefined,
      },
      editingRecord?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="record-modal-title" className="text-lg font-semibold text-slate-900">
              {editingRecord
                ? 'Editar registro'
                : prefill?.titleHint ?? 'Nuevo registro'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            aria-label="Cerrar ventana"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 px-6 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rec-type" className="mb-1.5 block text-sm font-medium text-slate-800">
                Tipo de evento <span className="text-red-600">*</span>
              </label>
              <select
                id="rec-type"
                value={form.type}
                onChange={(e) => handleTypeChange(e.target.value as RecordType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700"
              >
                {RECORD_TYPES_LIST.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rec-cat" className="mb-1.5 block text-sm font-medium text-slate-800">
                Gato <span className="text-red-600">*</span>
              </label>
              <select
                id="rec-cat"
                value={form.catId}
                onChange={(e) => {
                  setForm({ ...form, catId: e.target.value });
                  if (errors.catId) setErrors({ ...errors, catId: undefined });
                }}
                aria-invalid={Boolean(errors.catId)}
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700 ${
                  errors.catId ? 'border-red-500 bg-red-50/40' : 'border-slate-300 bg-white'
                }`}
              >
                {!form.catId && <option value="">Seleccionar gato...</option>}
                {allowAll && <option value={ALL_CATS_ID}>Todos los gatos</option>}
                {cats.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.catId && (
                <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                  {errors.catId}
                </p>
              )}
              {allowAll && !errors.catId && (
                <p className="mt-1 text-xs text-slate-500">
                  Podés elegir "Todos los gatos" para compras compartidas.
                </p>
              )}
            </div>
          </div>

          {needsCatFirst && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
              <p>
                Todavía no cargaste ningún gato. Para registrar un control, vacuna o peluquería, primero agregá uno.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestAddCat();
                }}
                className="mt-2 text-sm font-semibold text-teal-800 underline underline-offset-2 hover:text-teal-900"
              >
                Agregar mi primer gato
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rec-date" className="mb-1.5 block text-sm font-medium text-slate-800">
                Fecha realizada / turno <span className="text-red-600">*</span>
              </label>
              <input
                id="rec-date"
                type="date"
                value={form.date}
                onChange={(e) => {
                  setForm({ ...form, date: e.target.value });
                  if (errors.date || errors.nextDate) {
                    setErrors({ ...errors, date: undefined, nextDate: undefined });
                  }
                }}
                aria-invalid={Boolean(errors.date)}
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700 ${
                  errors.date ? 'border-red-500 bg-red-50/40' : 'border-slate-300 bg-white'
                }`}
              />
              {errors.date && (
                <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                  {errors.date}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="rec-next" className="mb-1.5 block text-sm font-medium text-slate-800">
                Próxima fecha (recordatorio)
              </label>
              <input
                id="rec-next"
                type="date"
                min={form.date || undefined}
                value={form.nextDate}
                onChange={(e) => {
                  setForm({ ...form, nextDate: e.target.value });
                  if (errors.nextDate) setErrors({ ...errors, nextDate: undefined });
                }}
                aria-invalid={Boolean(errors.nextDate)}
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700 ${
                  errors.nextDate ? 'border-red-500 bg-red-50/40' : 'border-slate-300 bg-white'
                }`}
              />
              {errors.nextDate ? (
                <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                  {errors.nextDate}
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">Te avisaremos 7 días antes en amarillo.</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="rec-cost" className="mb-1.5 block text-sm font-medium text-slate-800">
              Costo ($)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-medium text-slate-500">
                $
              </span>
              <input
                id="rec-cost"
                type="number"
                step="0.01"
                min="0"
                value={form.cost}
                onChange={(e) => {
                  setForm({ ...form, cost: e.target.value });
                  if (errors.cost) setErrors({ ...errors, cost: undefined });
                }}
                placeholder="0"
                aria-invalid={Boolean(errors.cost)}
                className={`w-full rounded-lg border py-2.5 pl-8 pr-3.5 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700 ${
                  errors.cost ? 'border-red-500 bg-red-50/40' : 'border-slate-300 bg-white'
                }`}
              />
            </div>
            {errors.cost && (
              <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                {errors.cost}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="rec-notes" className="mb-1.5 block text-sm font-medium text-slate-800">
              Notas
            </label>
            <textarea
              id="rec-notes"
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder={
                form.type === 'alimento'
                  ? 'Marca, peso de la bolsa (ej. 7.5 kg), tienda...'
                  : form.type === 'piedras'
                  ? 'Marca, tipo (aglomerantes, sílice, madera), cantidad...'
                  : 'Diagnóstico, vacuna aplicada, medicación, veterinario...'
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700"
            />
          </div>

          {editingRecord && form.nextDate && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800">
              <input
                type="checkbox"
                checked={form.completed}
                onChange={(e) => setForm({ ...form, completed: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
              />
              <span>Recordatorio marcado como realizado</span>
            </label>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={needsCatFirst}
              className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {editingRecord ? 'Guardar cambios' : 'Guardar registro'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
