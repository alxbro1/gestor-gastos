'use client';

import { useState, type ChangeEvent } from 'react';
import type { AccountDto, CategoryDto } from '@gastos/shared';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import {
  downloadBulkTemplate,
  parseBulkCsv,
  type BulkPreviewRow,
} from '@/features/transactions/lib/bulk-csv';

interface BulkUploadTransactionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: AccountDto;
  categories: CategoryDto[];
  onSuccess: () => void;
}

export function BulkUploadTransactionsModal({
  isOpen,
  onClose,
  account,
  categories,
  onSuccess,
}: BulkUploadTransactionsModalProps) {
  const [rows, setRows] = useState<BulkPreviewRow[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validItems = rows.flatMap((row) => (row.payload ? [row.payload] : []));
  const errorCount = rows.filter((row) => row.error !== null).length;

  function resetState() {
    setRows([]);
    setFileName(null);
    setError(null);
    setSubmitting(false);
  }

  function handleClose() {
    resetState();
    onClose();
  }

  async function handleDownloadTemplate() {
    setDownloading(true);
    setError(null);
    try {
      await downloadBulkTemplate(account, categories);
    } catch {
      setError('No se pudo generar la plantilla Excel');
    } finally {
      setDownloading(false);
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);
    setFileName(file.name);

    try {
      const text = await file.text();
      const result = parseBulkCsv(text, categories, account.members);
      setRows(result.rows);
      if (result.fileError) {
        setError(result.fileError);
      }
    } catch {
      setRows([]);
      setError('No se pudo leer el archivo CSV');
    }
  }

  function handleRemoveRow(rowId: string) {
    setRows((prev) => prev.filter((row) => row.id !== rowId));
  }

  async function handleConfirmImport() {
    if (validItems.length === 0 || errorCount > 0) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/proxy/accounts/${account.id}/transactions/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: validItems }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || 'Error al importar los movimientos');
        setSubmitting(false);
        return;
      }

      onSuccess();
      handleClose();
    } catch {
      setError('Error al comunicar con el servidor');
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Carga masiva por CSV"
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-600 space-y-0.5">
            <p className="font-semibold text-slate-800">1. Descargá la plantilla Excel</p>
            <p>
              Incluye <span className="font-medium">Carga_Masiva</span> (para guardar como
              CSV), <span className="font-medium">Categorias</span> e{' '}
              <span className="font-medium">Instrucciones_LLM</span>.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleDownloadTemplate}
            disabled={downloading}
          >
            {downloading ? 'Generando...' : '📥 Descargar plantilla Excel'}
          </Button>
        </div>

        <div className="p-3.5 rounded-xl border border-dashed border-slate-300 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-600 space-y-0.5">
            <p className="font-semibold text-slate-800">2. Subí tu archivo CSV</p>
            <p>{fileName ? `Archivo cargado: ${fileName}` : 'Formato UTF-8 (.csv)'}</p>
          </div>
          <label className="inline-flex items-center justify-center font-medium rounded-lg text-xs px-3 py-2 bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors cursor-pointer">
            Seleccionar CSV
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg font-medium">
            {error}
          </div>
        )}

        {rows.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                  {validItems.length} listos
                </span>
                {errorCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-semibold border border-rose-200">
                    {errorCount} con error
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={resetState}
                className="text-slate-500 hover:text-slate-700 font-medium cursor-pointer"
              >
                Limpiar
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-2 px-2.5">Fecha</th>
                    <th className="py-2 px-2.5">Descripción</th>
                    <th className="py-2 px-2.5">Categoría</th>
                    <th className="py-2 px-2.5 text-right">Monto</th>
                    <th className="py-2 px-2.5">Estado</th>
                    <th className="py-2 px-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => (
                    <tr
                      key={row.id}
                      className={row.error ? 'bg-rose-50/40' : 'hover:bg-slate-50/80'}
                    >
                      <td className="py-2 px-2.5 whitespace-nowrap text-slate-600">
                        {row.occurredAt || '-'}
                      </td>
                      <td className="py-2 px-2.5 font-medium text-slate-800 max-w-[180px] truncate">
                        {row.description || '-'}
                      </td>
                      <td className="py-2 px-2.5 text-slate-600">{row.categoryLabel}</td>
                      <td className="py-2 px-2.5 text-right whitespace-nowrap font-medium text-slate-800">
                        {row.currencyRaw} {row.amountRaw || '-'}
                      </td>
                      <td className="py-2 px-2.5">
                        {row.error ? (
                          <span className="text-rose-700 font-medium">{row.error}</span>
                        ) : (
                          <span className="text-emerald-700 font-semibold">OK</span>
                        )}
                      </td>
                      <td className="py-2 px-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.id)}
                          className="text-slate-400 hover:text-rose-600 px-1 cursor-pointer"
                          title="Quitar fila"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button variant="ghost" type="button" onClick={handleClose}>
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleConfirmImport}
            disabled={validItems.length === 0 || errorCount > 0 || submitting}
          >
            {submitting
              ? 'Importando...'
              : `Importar ${validItems.length} movimientos`}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
