import React, { useRef, useState } from 'react';
import { Download, FileCode2, Upload } from 'lucide-react';
import { CareRecord, CatProfile } from '../types';
import { getTodayISO, parseBackupJSON } from '../utils/careLogic';

interface BackupViewProps {
  cats: CatProfile[];
  records: CareRecord[];
  onImportRequest: (data: { cats: CatProfile[]; records: CareRecord[] }) => void;
}

export function BackupView({ cats, records, onImportRequest }: BackupViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const handleExportJSON = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      cats,
      records,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `libreta-felina-respaldo-${getTodayISO()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseBackupJSON(text);
      if (!result.valid || !result.data) {
        setImportError(result.error ?? 'No se pudo leer el archivo seleccionado.');
        return;
      }
      onImportRequest(result.data);
    };
    reader.onerror = () => {
      setImportError('Ocurrió un error al leer el archivo.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Respaldo y GitHub
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Descargá una copia de tus datos o guardá el archivo HTML completo en tu repositorio de GitHub.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Data backup card */}
        <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">Copia de seguridad de tus datos</h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Actualmente tenés{' '}
              <span className="font-semibold tabular-nums text-slate-900">
                {cats.length} {cats.length === 1 ? 'gato' : 'gatos'}
              </span>{' '}
              y{' '}
              <span className="font-semibold tabular-nums text-slate-900">
                {records.length} {records.length === 1 ? 'registro' : 'registros'}
              </span>{' '}
              guardados automáticamente en el navegador (<code className="text-xs">localStorage</code>).
            </p>
            <p className="text-sm leading-relaxed text-slate-600">
              Como esta primera versión no usa servidor ni base de datos, los datos quedan guardados solo en este dispositivo y navegador. Si borrás el historial o cambiás de celular/computadora, usá un archivo de respaldo para no perder nada.
            </p>
            {importError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700" role="alert">
                {importError}
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
            <button
              type="button"
              onClick={handleExportJSON}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Exportar respaldo (.json)
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Importar respaldo
            </button>
          </div>
        </section>

        {/* GitHub standalone HTML card */}
        <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">
              Guardar en GitHub (archivo único)
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Podés descargar la aplicación completa en un solo archivo{' '}
              <strong className="font-semibold text-slate-900">index.html</strong> (con todo el HTML, CSS y JavaScript adentro) para abrirla directo en tu navegador o publicarla gratis en GitHub Pages.
            </p>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-600">
              <li>Descargá el archivo <strong className="font-medium text-slate-800">index.html</strong> con el botón de abajo.</li>
              <li>En GitHub, creá un repositorio nuevo (por ejemplo, <code className="text-xs">libreta-felina</code>).</li>
              <li>Subí el archivo <code className="text-xs">index.html</code> (<em>Add file → Upload files</em>) y guardá los cambios.</li>
              <li>
                Opcional: en <em>Settings → Pages</em> elegí la rama <code className="text-xs">main</code> para tener tu propio enlace web.
              </li>
            </ol>
            <p className="text-xs text-slate-500">
              Nota: GitHub guarda la página web (la herramienta), mientras que tus registros de gatos se guardan de forma privada en el navegador que uses.
            </p>
          </div>

          <div className="mt-6 border-t border-slate-200 pt-5">
            <a
              href="/libreta-felina.html"
              download="index.html"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
            >
              <FileCode2 className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Descargar index.html para GitHub
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
