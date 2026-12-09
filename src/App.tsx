import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  ActiveTab,
  CareRecord,
  CatProfile,
  RECORD_TYPE_LABELS,
} from './types';
import {
  createId,
  getTodayISO,
  loadFromStorage,
  saveToStorage,
} from './utils/careLogic';
import { RemindersView } from './components/RemindersView';
import { CatsView } from './components/CatsView';
import { HistoryView } from './components/HistoryView';
import { BackupView } from './components/BackupView';
import { CatFormModal } from './components/CatFormModal';
import { RecordFormModal, RecordPrefill } from './components/RecordFormModal';
import { ConfirmModal } from './components/ConfirmModal';

interface PendingConfirm {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'recordatorios', label: 'Recordatorios' },
  { id: 'gatos', label: 'Gatos y fichas' },
  { id: 'historial', label: 'Tipos de cuidado' },
  { id: 'respaldo', label: 'Respaldo' },
];

export default function App() {
  const [cats, setCats] = useState<CatProfile[]>([]);
  const [records, setRecords] = useState<CareRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('recordatorios');
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CatProfile | null>(null);

  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<CareRecord | null>(null);
  const [recordPrefill, setRecordPrefill] = useState<RecordPrefill | null>(null);

  const [confirmState, setConfirmState] = useState<PendingConfirm | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const initial = loadFromStorage();
    setCats(initial.cats);
    setRecords(initial.records);
    setSelectedCatId('ALL_OVERVIEW');
    if (initial.error) {
      setToast(initial.error);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const saved = saveToStorage(cats, records);
    if (!saved) {
      setToast('No se pudieron guardar los cambios en este navegador.');
    }
  }, [cats, records, loaded]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message: string) => setToast(message);

  // Cat handlers
  const handleOpenAddCat = () => {
    setEditingCat(null);
    setCatModalOpen(true);
  };

  const handleOpenEditCat = (cat: CatProfile) => {
    setEditingCat(cat);
    setCatModalOpen(true);
  };

  const handleSaveCat = (data: Omit<CatProfile, 'id' | 'createdAt'>, editingId?: string) => {
    if (editingId) {
      setCats((prev) => prev.map((c) => (c.id === editingId ? { ...c, ...data } : c)));
      showToast(`Se actualizaron los datos de ${data.name}.`);
    } else {
      const newCat: CatProfile = {
        ...data,
        id: createId(),
        createdAt: new Date().toISOString(),
      };
      setCats((prev) => [...prev, newCat]);
      setSelectedCatId(newCat.id);
      showToast(`Se agregó a ${newCat.name}.`);
    }
  };

  const handleDeleteCatRequest = (cat: CatProfile) => {
    const associatedCount = records.filter((r) => r.catId === cat.id).length;
    const message =
      associatedCount > 0
        ? `Si eliminás a ${cat.name}, también se borrarán ${associatedCount} ${
            associatedCount === 1 ? 'registro asociado' : 'registros asociados'
          } de su historia clínica. Las compras compartidas ("Todos los gatos") se conservan.`
        : `¿Querés eliminar la ficha de ${cat.name}? Esta acción no se puede deshacer.`;

    setConfirmState({
      title: `Eliminar a ${cat.name}`,
      message,
      confirmLabel: 'Eliminar',
      destructive: true,
      onConfirm: () => {
        setCats((prev) => {
          const remaining = prev.filter((c) => c.id !== cat.id);
          if (selectedCatId === cat.id) {
            setSelectedCatId('ALL_OVERVIEW');
          }
          return remaining;
        });
        setRecords((prev) => prev.filter((r) => r.catId !== cat.id));
        setConfirmState(null);
        showToast(`Se eliminó a ${cat.name}.`);
      },
    });
  };

  // Record handlers
  const handleOpenAddRecord = (prefill: RecordPrefill | null = null) => {
    setEditingRecord(null);
    setRecordPrefill(prefill);
    setRecordModalOpen(true);
  };

  const handleOpenEditRecord = (record: CareRecord) => {
    setEditingRecord(record);
    setRecordPrefill(null);
    setRecordModalOpen(true);
  };

  const handleSaveRecord = (data: Omit<CareRecord, 'id' | 'createdAt'>, editingId?: string) => {
    if (editingId) {
      setRecords((prev) => prev.map((r) => (r.id === editingId ? { ...r, ...data } : r)));
      showToast('Registro actualizado.');
    } else {
      const newRecord: CareRecord = {
        ...data,
        id: createId(),
        createdAt: new Date().toISOString(),
      };
      setRecords((prev) => [newRecord, ...prev]);
      showToast(`${RECORD_TYPE_LABELS[newRecord.type]} guardado.`);
    }
  };

  const handleDeleteRecordRequest = (record: CareRecord) => {
    setConfirmState({
      title: 'Eliminar registro',
      message: `¿Querés eliminar este registro de ${RECORD_TYPE_LABELS[record.type]}? Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar',
      destructive: true,
      onConfirm: () => {
        setRecords((prev) => prev.filter((r) => r.id !== record.id));
        setConfirmState(null);
        showToast('Registro eliminado.');
      },
    });
  };

  const handleMarkDone = (record: CareRecord, createFollowUp: boolean) => {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === record.id
          ? { ...r, completed: true, completedAt: new Date().toISOString() }
          : r
      )
    );
    showToast(`Recordatorio de ${RECORD_TYPE_LABELS[record.type]} marcado como realizado.`);

    if (createFollowUp) {
      handleOpenAddRecord({
        catId: record.catId,
        type: record.type,
        date: getTodayISO(),
        notes: record.notes,
        titleHint: `Registrar nuevo: ${RECORD_TYPE_LABELS[record.type]}`,
      });
    }
  };

  const handleSelectCatAndNavigate = (catId: string) => {
    setSelectedCatId(catId);
    setActiveTab('gatos');
  };

  const handleImportRequest = (data: { cats: CatProfile[]; records: CareRecord[] }) => {
    setConfirmState({
      title: 'Importar copia de seguridad',
      message: `Se reemplazarán los datos actuales por ${data.cats.length} ${
        data.cats.length === 1 ? 'gato' : 'gatos'
      } y ${data.records.length} ${data.records.length === 1 ? 'registro' : 'registros'} del archivo seleccionado.`,
      confirmLabel: 'Importar y reemplazar',
      onConfirm: () => {
        setCats(data.cats);
        setRecords(data.records);
        setSelectedCatId(data.cats[0]?.id ?? null);
        setConfirmState(null);
        setActiveTab('recordatorios');
        showToast('Copia de seguridad importada correctamente.');
      },
    });
  };

  return (
    <div className="flex min-h-screen flex-col text-slate-900">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('recordatorios')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            Libreta Felina
          </button>

          <nav
            className="hidden items-center gap-6 md:flex"
            aria-label="Secciones principales"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                    active
                      ? 'border-teal-700 text-teal-800'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => handleOpenAddRecord()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Nuevo registro</span>
          </button>
        </div>

        {/* Mobile navigation row (non-desktop only, compact height) */}
        <nav
          className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-3 py-1.5 md:hidden"
          aria-label="Navegación móvil"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {activeTab === 'recordatorios' && (
          <RemindersView
            cats={cats}
            records={records}
            onAddCat={handleOpenAddCat}
            onAddRecord={() => handleOpenAddRecord()}
            onEditRecord={handleOpenEditRecord}
            onDeleteRecord={handleDeleteRecordRequest}
            onMarkDone={handleMarkDone}
            onSelectCat={handleSelectCatAndNavigate}
          />
        )}

        {activeTab === 'gatos' && (
          <CatsView
            cats={cats}
            records={records}
            selectedCatId={selectedCatId}
            onSelectCat={setSelectedCatId}
            onAddCat={handleOpenAddCat}
            onEditCat={handleOpenEditCat}
            onDeleteCat={handleDeleteCatRequest}
            onAddRecordForCat={(catId) =>
              handleOpenAddRecord(catId === 'ALL_OVERVIEW' ? null : { catId })
            }
            onEditRecord={handleOpenEditRecord}
            onDeleteRecord={handleDeleteRecordRequest}
            onMarkDone={handleMarkDone}
          />
        )}

        {activeTab === 'historial' && (
          <HistoryView
            cats={cats}
            records={records}
            onAddRecord={(type) => handleOpenAddRecord(type ? { type } : null)}
            onEditRecord={handleOpenEditRecord}
            onDeleteRecord={handleDeleteRecordRequest}
            onMarkDone={handleMarkDone}
            onSelectCat={handleSelectCatAndNavigate}
          />
        )}

        {activeTab === 'respaldo' && (
          <BackupView
            cats={cats}
            records={records}
            onImportRequest={handleImportRequest}
          />
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:px-6">
          <span>Libreta Felina · Tus datos se guardan localmente en este navegador.</span>
          <button
            type="button"
            onClick={() => setActiveTab('respaldo')}
            className="font-medium text-slate-700 underline-offset-2 hover:text-teal-800 hover:underline"
          >
            Exportar respaldo o descargar HTML
          </button>
        </div>
      </footer>

      {/* Modals */}
      <CatFormModal
        isOpen={catModalOpen}
        editingCat={editingCat}
        onClose={() => setCatModalOpen(false)}
        onSave={handleSaveCat}
      />

      <RecordFormModal
        isOpen={recordModalOpen}
        cats={cats}
        editingRecord={editingRecord}
        prefill={recordPrefill}
        onClose={() => setRecordModalOpen(false)}
        onSave={handleSaveRecord}
        onRequestAddCat={handleOpenAddCat}
      />

      <ConfirmModal
        isOpen={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
