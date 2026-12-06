import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CatProfile, CatSex } from '../types';
import { CatFormInput, getTodayISO, validateCatInput } from '../utils/careLogic';

interface CatFormModalProps {
  isOpen: boolean;
  editingCat: CatProfile | null;
  onClose: () => void;
  onSave: (data: Omit<CatProfile, 'id' | 'createdAt'>, editingId?: string) => void;
}

const INITIAL_FORM: CatFormInput = {
  name: '',
  birthDate: '',
  approxAge: '',
  weightKg: '',
  sex: 'No especificado',
  notes: '',
};

export function CatFormModal({ isOpen, editingCat, onClose, onSave }: CatFormModalProps) {
  const [form, setForm] = useState<CatFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof CatFormInput, string>>>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingCat) {
      setForm({
        name: editingCat.name,
        birthDate: editingCat.birthDate ?? '',
        approxAge: editingCat.approxAge ?? '',
        weightKg: editingCat.weightKg !== undefined ? String(editingCat.weightKg) : '',
        sex: editingCat.sex,
        notes: editingCat.notes ?? '',
      });
    } else {
      setForm(INITIAL_FORM);
    }
    setErrors({});
  }, [isOpen, editingCat]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const todayISO = getTodayISO();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateCatInput(form, todayISO);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }

    onSave(
      {
        name: form.name.trim(),
        birthDate: form.birthDate.trim() || undefined,
        approxAge: !form.birthDate.trim() && form.approxAge.trim() ? form.approxAge.trim() : undefined,
        weightKg: result.parsedWeight,
        sex: form.sex,
        notes: form.notes.trim() || undefined,
      },
      editingCat?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cat-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="cat-modal-title" className="text-lg font-semibold text-slate-900">
            {editingCat ? `Editar a ${editingCat.name}` : 'Agregar gato'}
          </h2>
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
          <div>
            <label htmlFor="cat-name" className="mb-1.5 block text-sm font-medium text-slate-800">
              Nombre <span className="text-red-600">*</span>
            </label>
            <input
              id="cat-name"
              type="text"
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                if (errors.name) setErrors({ ...errors, name: undefined });
              }}
              placeholder="Ej. Luna, Milo, Simba"
              maxLength={60}
              autoFocus
              aria-invalid={Boolean(errors.name)}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700 ${
                errors.name ? 'border-red-500 bg-red-50/40' : 'border-slate-300 bg-white'
              }`}
            />
            {errors.name && (
              <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                {errors.name}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cat-birth" className="mb-1.5 block text-sm font-medium text-slate-800">
                Fecha de nacimiento
              </label>
              <input
                id="cat-birth"
                type="date"
                max={todayISO}
                value={form.birthDate}
                onChange={(e) => {
                  setForm({ ...form, birthDate: e.target.value });
                  if (errors.birthDate) setErrors({ ...errors, birthDate: undefined });
                }}
                aria-invalid={Boolean(errors.birthDate)}
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700 ${
                  errors.birthDate ? 'border-red-500 bg-red-50/40' : 'border-slate-300 bg-white'
                }`}
              />
              {errors.birthDate ? (
                <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                  {errors.birthDate}
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">Si la cargás, calculamos la edad.</p>
              )}
            </div>

            <div>
              <label htmlFor="cat-age" className="mb-1.5 block text-sm font-medium text-slate-800">
                Edad aproximada
              </label>
              <input
                id="cat-age"
                type="text"
                value={form.approxAge}
                disabled={Boolean(form.birthDate)}
                onChange={(e) => setForm({ ...form, approxAge: e.target.value })}
                placeholder="Ej. 4 años"
                maxLength={40}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700 disabled:bg-slate-100 disabled:text-slate-400"
              />
              <p className="mt-1 text-xs text-slate-500">Opcional, si no sabés la fecha exacta.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cat-weight" className="mb-1.5 block text-sm font-medium text-slate-800">
                Peso (kg)
              </label>
              <input
                id="cat-weight"
                type="number"
                step="0.05"
                min="0.05"
                max="30"
                value={form.weightKg}
                onChange={(e) => {
                  setForm({ ...form, weightKg: e.target.value });
                  if (errors.weightKg) setErrors({ ...errors, weightKg: undefined });
                }}
                placeholder="Ej. 4.2"
                aria-invalid={Boolean(errors.weightKg)}
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700 ${
                  errors.weightKg ? 'border-red-500 bg-red-50/40' : 'border-slate-300 bg-white'
                }`}
              />
              {errors.weightKg && (
                <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                  {errors.weightKg}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="cat-sex" className="mb-1.5 block text-sm font-medium text-slate-800">
                Sexo
              </label>
              <select
                id="cat-sex"
                value={form.sex}
                onChange={(e) => setForm({ ...form, sex: e.target.value as CatSex })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700"
              >
                <option value="No especificado">No especificado</option>
                <option value="Hembra">Hembra</option>
                <option value="Macho">Macho</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="cat-notes" className="mb-1.5 block text-sm font-medium text-slate-800">
              Notas generales
            </label>
            <textarea
              id="cat-notes"
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Alergias, castración, número de chip, veterinario de cabecera..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-700"
            />
          </div>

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
              className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
            >
              {editingCat ? 'Guardar cambios' : 'Guardar gato'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
