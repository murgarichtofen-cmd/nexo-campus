import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AlertCircle, FolderOpen, X } from 'lucide-react';
import { LoadingSpinner, Pagination, SearchBar } from '../common.jsx';
import { useDebounced } from '../../hooks.js';
import { requestMessage } from './model.js';

export function useSearch() {
  const [input, setInput] = useState('');
  const query = useDebounced(input.trim(), 220);
  return { input, setInput, query };
}

export function PageHeading({ title, description, children }) {
  return <div className="mg-heading">
    <div><h1>{title}</h1><p>{description}</p></div>
    {children}
  </div>;
}

export function SearchField({ label, value, onChange, placeholder }) {
  return <div className="mg-search"><SearchBar label={label} value={value} onChange={onChange} placeholder={placeholder} /></div>;
}

export function SelectFilter({ label, value, onChange, options, defaultText }) {
  return <label className="mg-select-filter">
    <span className="visually-hidden">{label}</span>
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{defaultText}</option>
      {options.map((item) => {
        const option = typeof item === 'string' ? { value: item, label: item } : item;
        return <option key={option.value} value={option.value}>{option.label}</option>;
      })}
    </select>
  </label>;
}

export function Feedback({ message }) {
  if (!message) return null;
  return <div role="alert" className="mg-feedback mg-feedback-error">
    <AlertCircle size={18} aria-hidden="true" /> <span>{message}</span>
  </div>;
}

export function DataState({ resource, children }) {
  if (resource.error) return <div className="mg-load-state">
    <Feedback message={requestMessage(resource.error)} />
    <button type="button" className="mg-btn mg-btn-secondary" onClick={resource.reload}>Reintentar</button>
  </div>;
  if (!resource.data) return <LoadingSpinner label="Cargando datos…" />;
  return children(resource.data);
}

export function EmptyMessage({ title, description }) {
  return <div className="mg-empty">
    <span className="mg-empty-icon"><FolderOpen size={22} aria-hidden="true" /></span>
    <strong>{title}</strong>
    {description && <p>{description}</p>}
  </div>;
}

// El diálogo nativo retiene el foco y envía el evento cancel con Escape.
export function ManagementDialog({ title, description, children, onClose, busy = false, compact = false }) {
  const id = useId();
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);

  return <dialog ref={ref} className={`mg-dialog${compact ? ' mg-dialog-compact' : ''}`} aria-labelledby={`${id}-title`}
    aria-describedby={description ? `${id}-description` : undefined}
    onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
    <div className="mg-dialog-head">
      <div>
        <h2 id={`${id}-title`}>{title}</h2>
        {description && <p id={`${id}-description`}>{description}</p>}
      </div>
      <button type="button" className="mg-icon-btn" onClick={onClose} disabled={busy} aria-label="Cerrar">
        <X size={20} aria-hidden="true" />
      </button>
    </div>
    {children}
  </dialog>;
}

export function ConfirmAction({ title, description, action, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function confirm(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await onConfirm();
    } catch (failure) {
      setError(requestMessage(failure));
      setBusy(false);
    }
  }

  return <ManagementDialog title={title} description={description} onClose={onClose} busy={busy} compact>
    <form className="mg-form" onSubmit={confirm}>
      <Feedback message={error} />
      <div className="mg-form-actions">
        <button type="button" className="mg-btn mg-btn-secondary" onClick={onClose} disabled={busy}>Volver</button>
        <button className="mg-btn mg-btn-danger" disabled={busy}>{busy ? 'Procesando…' : action}</button>
      </div>
    </form>
  </ManagementDialog>;
}

export function DataTable({ columns, rows, label, emptyTitle, emptyDescription }) {
  const [page, setPage] = useState(1);
  const size = 8;
  const lastPage = Math.max(1, Math.ceil(rows.length / size));
  const currentPage = Math.min(page, lastPage);
  const start = (currentPage - 1) * size;
  const shownRows = useMemo(() => rows.slice(start, start + size), [rows, start]);

  if (!rows.length) return <EmptyMessage title={emptyTitle} description={emptyDescription} />;

  return <>
    <div className="mg-table-scroll" role="region" aria-label={label} tabIndex={0}>
      <table className="mg-table" aria-label={label}>
        <thead><tr>{columns.map((column) => <th key={column.label} scope="col">{column.label}</th>)}</tr></thead>
        <tbody>{shownRows.map((row) => <tr key={row.id}>
          {columns.map((column) => <td key={column.label}>{column.cell(row)}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
    <div className="mg-pagination">
      <span>{start + 1}–{Math.min(start + size, rows.length)} de {rows.length}</span>
      <Pagination page={currentPage} totalPages={lastPage} onChange={setPage} />
    </div>
  </>;
}
