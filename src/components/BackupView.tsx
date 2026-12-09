import React, { useRef, useState } from 'react';
import { Check, Copy, Download, FileCode2, Upload } from 'lucide-react';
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
  const [htmlFeedback, setHtmlFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedHtml, setCopiedHtml] = useState(false);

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

  const fetchStandaloneHTML = async (): Promise<string> => {
    const res = await fetch('/libreta-felina.html', { cache: 'no-store' });
    if (!res.ok) {
      throw new Error('No se pudo obtener el archivo HTML.');
    }
    return res.text();
  };

  const handleDownloadHTML = async () => {
    setHtmlFeedback(null);
    try {
      const htmlText = await fetchStandaloneHTML();
      const blob = new Blob([htmlText], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'index.html';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setHtmlFeedback({
        type: 'ok',
        text: 'Descarga iniciada como index.html. Si tu navegador no la guardó, usá «Copiar código HTML».',
      });
    } catch {
      setHtmlFeedback({
        type: 'err',
        text: 'No se pudo descargar el archivo. Probá con el botón «Copiar código HTML».',
      });
    }
  };

  const handleCopyHTML = async () => {
    setHtmlFeedback(null);
    try {
      const htmlText = await fetchStandaloneHTML();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(htmlText);
      } else {
        const area = document.createElement('textarea');
        area.value = htmlText;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
      }
      setCopiedHtml(true);
      setHtmlFeedback({
        type: 'ok',
        text: 'Código copiado. En GitHub abrí index.html, tocá el lápiz (Editar), pegá todo y tocá «Commit changes».',
      });
      window.setTimeout(() => setCopiedHtml(false), 3000);
    } catch {
      setHtmlFeedback({
        type: 'err',
        text: 'No se pudo copiar automáticamente. Probá descargar el archivo index.html.',
      });
    }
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
        <p className="mt-1 text-sm text-slate-800">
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
              Podés descargar el archivo <strong className="font-semibold text-slate-900">index.html</strong> completo o copiar todo su código para pegarlo directo en GitHub.
            </p>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-600">
              <li>Descargá <strong className="font-medium text-slate-800">index.html</strong> (o tocá <strong className="font-medium text-slate-800">Copiar código HTML</strong>).</li>
              <li>En GitHub, entrá a tu repositorio (o creá uno nuevo).</li>
              <li>Subí el archivo con <em>Add file → Upload files</em> — o si copiaste el código, abrí <code className="text-xs">index.html</code>, tocá el lápiz (Editar), borrá lo anterior y pegá el nuevo código.</li>
              <li>Tocá el botón verde <strong className="font-medium text-slate-800">Commit changes</strong> para confirmar.</li>
            </ol>
            {htmlFeedback && (
              <p
                className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                  htmlFeedback.type === 'ok'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
                role="status"
              >
                {htmlFeedback.text}
              </p>
            )}
            <p className="text-xs text-slate-500">
              Nota: GitHub guarda la página web, mientras que tus registros de gatos se guardan de forma privada en tu navegador.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
            <button
              type="button"
              onClick={handleDownloadHTML}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
            >
              <FileCode2 className="h-4 w-4" aria-hidden="true" />
              Descargar index.html
            </button>
            <button
              type="button"
              onClick={handleCopyHTML}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
            >
              {copiedHtml ? (
                <>
                  <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  Código copiado
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-slate-600" aria-hidden="true" />
                  Copiar código HTML
                </>
              )}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
