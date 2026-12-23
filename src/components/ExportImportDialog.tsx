import { Check, Copy, Download, RotateCcw, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ProjectWorkspace } from '../types';
import { validateWorkspace } from '../utils/storage';

interface ExportImportDialogProps {
  open: boolean;
  workspace: ProjectWorkspace;
  onClose: () => void;
  onImport: (ws: ProjectWorkspace) => void;
  onReset: () => void;
}

export function ExportImportDialog({
  open,
  workspace,
  onClose,
  onImport,
  onReset,
}: ExportImportDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [importText, setImportText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const jsonString = JSON.stringify(workspace, null, 2);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setError(null);
      setCopied(false);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Safari fallback for closedby="any" light dismiss
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    if ('closedBy' in HTMLDialogElement.prototype) {
      return () => dialog.removeEventListener('close', handleClose);
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [onClose]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonString);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Clipboard permission denied. Select and copy the JSON manually.');
    }
  };

  const handleDownload = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = workspace.projectName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'shopbench-project';
    a.href = url;
    a.download = `${slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSubmit = () => {
    if (!importText.trim()) {
      setError('Paste exported ShopBench JSON or choose a .json file.');
      return;
    }
    try {
      const parsed = JSON.parse(importText) as unknown;
      const valid = validateWorkspace(parsed);
      if (!valid) {
        setError('Invalid ShopBench JSON structure.');
        return;
      }
      onImport(valid);
      setImportText('');
      setError(null);
      dialogRef.current?.close();
    } catch {
      setError('Could not parse JSON. Check syntax and try again.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setImportText(text);
      setError(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="export-dialog-title"
      className="cad-dialog"
    >
      <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}>
        <h1 id="export-dialog-title" className="font-mono-num text-sm font-bold tracking-wider uppercase">
          Project JSON Export / Import
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close dialog"
          className="cursor-pointer rounded p-1"
          style={{ color: 'var(--text-muted)' }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 p-4 text-xs">
        {/* Export */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-mono-num font-semibold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
              Export Current Workspace
            </span>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={handleCopy} className="cad-btn py-1 text-xs">
                {copied ? <Check className="h-3.5 w-3.5" style={{ color: 'var(--success)' }} /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy JSON'}</span>
              </button>
              <button type="button" onClick={handleDownload} className="cad-btn cad-btn-primary py-1 text-xs">
                <Download className="h-3.5 w-3.5" />
                <span>Download .json</span>
              </button>
            </div>
          </div>
          <textarea
            readOnly
            rows={6}
            value={jsonString}
            aria-label="Current workspace JSON"
            className="cad-input font-mono-num w-full resize-y text-[11px]"
          />
        </div>

        {/* Import */}
        <div className="border-t pt-3" style={{ borderColor: 'var(--border-hairline)' }}>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-mono-num font-semibold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
              Import Workspace JSON
            </span>
            <label className="cad-btn cursor-pointer py-1 text-xs">
              <Upload className="h-3.5 w-3.5" />
              <span>Load File</span>
              <input type="file" accept="application/json,.json" onChange={handleFileChange} className="sr-only" />
            </label>
          </div>
          <textarea
            rows={4}
            value={importText}
            onChange={(e) => {
              setImportText(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Paste exported ShopBench JSON here…"
            aria-label="Paste JSON to import"
            className="cad-input font-mono-num w-full resize-y text-[11px]"
          />
          {error && (
            <p className="mt-1 font-medium" style={{ color: 'var(--danger)' }}>
              {error}
            </p>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: 'var(--border-hairline)' }}>
          <button
            type="button"
            onClick={() => {
              onReset();
              dialogRef.current?.close();
            }}
            className="cad-btn py-1.5 text-xs"
            style={{ color: 'var(--danger)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset to Classic Bookshelf</span>
          </button>

          <form method="dialog" className="flex items-center gap-2">
            <button type="submit" value="cancel" className="cad-btn py-1.5 text-xs">
              Close
            </button>
            <button
              type="button"
              onClick={handleImportSubmit}
              className="cad-btn cad-btn-primary py-1.5 text-xs"
            >
              Apply Import
            </button>
          </form>
        </div>
      </div>
    </dialog>
  );
}
