import { useEffect, useRef, useState } from 'react';
import {
  saveConsultation,
  addAttachment,
  deleteAttachment,
  viewAttachmentFile,
  saveInvoice,
  updateInvoiceStatus,
} from '../../api/appointments';

const STATUS_BADGE = {
  pending: 'bg-amber-50 text-amber-700 border border-amber-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  completed: 'bg-teal-50 text-teal-700 border border-teal-200',
  rejected: 'bg-rose-50 text-rose-700 border border-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 border border-slate-200',
};

const INVOICE_STATUSES = ['pending', 'paid', 'overdue', 'cancelled'];
const INVOICE_DOT = {
  pending: 'bg-amber-500',
  paid: 'bg-emerald-500',
  overdue: 'bg-rose-500',
  cancelled: 'bg-slate-400',
};
const INVOICE_BADGE = {
  pending: 'bg-amber-50 text-amber-700 border border-amber-200',
  paid: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  overdue: 'bg-rose-50 text-rose-700 border border-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 border border-slate-200',
};

const ATTACHMENT_TYPES = [
  { value: 'prescription', label: 'Prescription' },
  { value: 'report', label: 'Report' },
  { value: 'document', label: 'Document' },
  { value: 'other', label: 'Other' },
];
const ATTACHMENT_ICON = {
  prescription: 'prescriptions',
  report: 'lab_profile',
  document: 'description',
  other: 'attach_file',
};

const TABS = [
  { key: 'overview', label: 'Overview', icon: 'info' },
  { key: 'consultation', label: 'Consultation', icon: 'medication' },
  { key: 'documents', label: 'Documents', icon: 'description' },
  { key: 'invoice', label: 'Invoice', icon: 'receipt_long' },
];

const inputClass =
  'w-full rounded-md border border-border bg-surface px-3 py-2 text-body-sm text-on-surface outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500';

function initials(name) {
  return (name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateShort(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatMoney(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export default function AppointmentDetailDrawer({ appointment, patient, doctorUser, onClose, onStatusChange, onUpdated }) {
  const [appt, setAppt] = useState(appointment);
  const [tab, setTab] = useState('overview');
  const [actingId, setActingId] = useState(null);

  useEffect(() => {
    setAppt(appointment);
  }, [appointment]);

  const person = patient || appt.patient || {};

  const applyUpdate = (updated) => {
    setAppt(updated);
    onUpdated?.(updated);
  };

  const handleStatus = async (status) => {
    setActingId(appt._id);
    await onStatusChange(appt._id, status);
    setActingId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60" onClick={onClose}>
      <aside
        className="flex h-full w-full max-w-[540px] flex-col border-l border-border bg-surface-container-low shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-border p-6">
          <div className="min-w-0">
            <span
              className={`mb-3 inline-block rounded-full px-3 py-1 text-caption-label font-bold uppercase tracking-wider capitalize ${
                STATUS_BADGE[appt.status] || STATUS_BADGE.pending
              }`}
            >
              {appt.status} Appointment
            </span>
            <h2 className="text-h2 text-on-surface">{formatDate(appt.date)}</h2>
            <p className="mt-1 truncate text-body-sm text-on-surface-variant">
              {appt.timeSlot} • {person.name}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex-shrink-0 rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="flex gap-1 overflow-x-auto border-b border-border px-6 pt-3">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex flex-shrink-0 items-center gap-1.5 rounded-t-lg px-4 py-2.5 text-body-sm font-medium transition-colors ${
                tab === t.key
                  ? 'border-b-2 border-emerald-600 text-emerald-600 font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">{t.icon}</span>
              {t.label}
              {t.key === 'documents' && appt.attachments?.length > 0 && (
                <span className="rounded-full bg-surface-container-high px-1.5 text-[10px] font-bold">
                  {appt.attachments.length}
                </span>
              )}
              {t.key === 'invoice' && appt.invoice && (
                <span className={`h-1.5 w-1.5 rounded-full ${INVOICE_DOT[appt.invoice.status]}`} />
              )}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'overview' && (
            <OverviewTab appt={appt} person={person} doctorUser={doctorUser} actingId={actingId} onStatus={handleStatus} />
          )}
          {tab === 'consultation' && <ConsultationTab appt={appt} onSaved={applyUpdate} />}
          {tab === 'documents' && <DocumentsTab appt={appt} onSaved={applyUpdate} />}
          {tab === 'invoice' && <InvoiceTab appt={appt} onSaved={applyUpdate} />}
        </div>
      </aside>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-1 block text-body-sm font-medium text-on-surface-variant">{label}</label>
      {children}
    </div>
  );
}

function InfoTile({ icon, label, value }) {
  return (
    <div className="rounded-xl border border-border bg-surface-container p-4">
      <div className="mb-2 flex items-center gap-2">
        <span className="material-symbols-outlined text-[20px] text-emerald-600">{icon}</span>
        <span className="text-caption-label font-bold uppercase text-on-surface-variant">{label}</span>
      </div>
      <p className="truncate text-body-sm font-bold text-on-surface">{value}</p>
    </div>
  );
}

function OverviewTab({ appt, person, doctorUser, actingId, onStatus }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4 rounded-2xl bg-surface-container p-6">
        <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-lg font-semibold text-emerald-600">
          {initials(person.name)}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-body-lg font-bold text-on-surface">{person.name}</h3>
          <p className="truncate text-body-sm text-on-surface-variant">{person.email}</p>
          {person.phone && <p className="truncate text-body-sm text-on-surface-variant">{person.phone}</p>}
        </div>
      </div>

      {doctorUser && (
        <div>
          <h4 className="mb-2 text-caption-label font-bold uppercase tracking-widest text-on-surface-variant">
            Primary Care Team
          </h4>
          <div className="flex items-center gap-4 rounded-xl border border-border/50 bg-surface-container p-4">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-caption-label font-semibold text-emerald-700">
              {initials(doctorUser.name)}
            </div>
            <div>
              <p className="text-body-sm font-bold text-on-surface">Dr. {doctorUser.name}</p>
              <p className="text-caption-label text-on-surface-variant">
                {appt.type === 'clinic' ? 'Clinic Visit' : appt.type}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <InfoTile icon="calendar_today" label="Date" value={appt.date} />
        <InfoTile icon="schedule" label="Time" value={appt.timeSlot} />
        <InfoTile icon="medical_services" label="Type" value={appt.type === 'clinic' ? 'Clinic Visit' : appt.type} />
        <InfoTile icon="update" label="Booked" value={formatDateTime(appt.createdAt)} />
      </div>

      <div className="rounded-xl border border-border bg-surface-container p-4">
        <p className="mb-1 text-caption-label font-bold text-on-surface-variant">PATIENT&apos;S NOTE AT BOOKING</p>
        <p className="text-body-sm text-on-surface">{appt.notes || 'No notes were added for this visit.'}</p>
      </div>

      <div className="flex flex-col gap-3">
        {appt.status === 'pending' && (
          <>
            <button
              onClick={() => onStatus('confirmed')}
              disabled={actingId === appt._id}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-4 font-bold text-white shadow-lg shadow-emerald-600/10 transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              <span className="material-symbols-outlined">check_circle</span>
              {actingId === appt._id ? 'Confirming…' : 'Confirm Appointment'}
            </button>
            <button
              onClick={() => onStatus('rejected')}
              disabled={actingId === appt._id}
              className="flex-1 rounded-xl border border-border py-3 font-bold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
            >
              Reject
            </button>
          </>
        )}
        {appt.status === 'confirmed' && (
          <button
            onClick={() => onStatus('completed')}
            disabled={actingId === appt._id}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-4 font-bold text-white shadow-lg shadow-emerald-600/10 transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            <span className="material-symbols-outlined">edit_note</span>
            {actingId === appt._id ? 'Updating…' : 'Mark Completed'}
          </button>
        )}
        {['completed', 'rejected', 'cancelled'].includes(appt.status) && (
          <p className="text-center text-body-sm text-on-surface-variant">No further status action needed.</p>
        )}
      </div>
    </div>
  );
}

function emptyMedicine() {
  return { name: '', dosage: '', frequency: '', duration: '' };
}

function ConsultationTab({ appt, onSaved }) {
  const [diagnosis, setDiagnosis] = useState(appt.consultation?.diagnosis || '');
  const [precautions, setPrecautions] = useState(appt.consultation?.precautions || '');
  const [summary, setSummary] = useState(appt.consultation?.summary || '');
  const [medicines, setMedicines] = useState(
    appt.consultation?.medicines?.length ? appt.consultation.medicines.map((m) => ({ ...m })) : [emptyMedicine()]
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const updateMedicine = (i, field, value) =>
    setMedicines((prev) => prev.map((m, idx) => (idx === i ? { ...m, [field]: value } : m)));
  const addMedicine = () => setMedicines((prev) => [...prev, emptyMedicine()]);
  const removeMedicine = (i) => setMedicines((prev) => prev.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    setSaving(true);
    const cleanMedicines = medicines.filter((m) => m.name.trim());
    const updated = await saveConsultation(appt._id, { diagnosis, precautions, summary, medicines: cleanMedicines });
    onSaved(updated);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="flex flex-col gap-5">
      {appt.consultation?.updatedAt && (
        <p className="text-caption-label text-on-surface-variant">
          Last updated {formatDateTime(appt.consultation.updatedAt)}
        </p>
      )}
      <Field label="Diagnosis">
        <input
          value={diagnosis}
          onChange={(e) => setDiagnosis(e.target.value)}
          placeholder="e.g. Acute gastritis"
          className={inputClass}
        />
      </Field>
      <Field label="What was discussed / told to the patient">
        <textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          rows={3}
          placeholder="Summary of the consultation…"
          className={inputClass}
        />
      </Field>
      <Field label="Precautions">
        <textarea
          value={precautions}
          onChange={(e) => setPrecautions(e.target.value)}
          rows={2}
          placeholder="e.g. Avoid spicy food, rest for 3 days…"
          className={inputClass}
        />
      </Field>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="text-body-sm font-medium text-on-surface-variant">Medicines Prescribed</label>
          <button
            type="button"
            onClick={addMedicine}
            className="flex items-center gap-1 text-caption-label font-medium text-emerald-600 hover:underline"
          >
            <span className="material-symbols-outlined text-[16px]">add</span> Add medicine
          </button>
        </div>
        <div className="flex flex-col gap-3">
          {medicines.map((m, i) => (
            <div key={i} className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-3">
              <div className="flex items-center gap-2">
                <input
                  value={m.name}
                  onChange={(e) => updateMedicine(i, 'name', e.target.value)}
                  placeholder="Medicine name"
                  className={`${inputClass} flex-1`}
                />
                <button
                  type="button"
                  onClick={() => removeMedicine(i)}
                  className="flex flex-shrink-0 items-center justify-center rounded-md border border-border px-2 py-2 text-destructive hover:bg-destructive/10"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={m.dosage}
                  onChange={(e) => updateMedicine(i, 'dosage', e.target.value)}
                  placeholder="Dosage"
                  className={inputClass}
                />
                <input
                  value={m.frequency}
                  onChange={(e) => updateMedicine(i, 'frequency', e.target.value)}
                  placeholder="Frequency"
                  className={inputClass}
                />
                <input
                  value={m.duration}
                  onChange={(e) => updateMedicine(i, 'duration', e.target.value)}
                  placeholder="Duration"
                  className={inputClass}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="rounded-xl bg-emerald-600 py-3 font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
      >
        {saving ? 'Saving…' : 'Save Consultation Notes'}
      </button>
      {saved && <p className="text-center text-body-sm text-emerald-600 font-medium">Saved.</p>}
    </div>
  );
}

function DocumentsTab({ appt, onSaved }) {
  const fileInputRef = useRef(null);
  const [uploadType, setUploadType] = useState('prescription');
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [error, setError] = useState('');

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const updated = await addAttachment(appt._id, file, uploadType);
      onSaved(updated);
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed');
    }
    setUploading(false);
    e.target.value = '';
  };

  const handleDelete = async (attachmentId) => {
    setDeletingId(attachmentId);
    const updated = await deleteAttachment(appt._id, attachmentId);
    onSaved(updated);
    setDeletingId(null);
  };

  const handleView = async (attachmentId) => {
    setViewingId(attachmentId);
    try {
      const objectUrl = await viewAttachmentFile(appt._id, attachmentId);
      window.open(objectUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not open document');
    }
    setViewingId(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-border p-4">
        <select value={uploadType} onChange={(e) => setUploadType(e.target.value)} className={`${inputClass} w-auto`}>
          {ATTACHMENT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-caption-label font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[18px]">upload_file</span>
          {uploading ? 'Uploading…' : 'Upload document'}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp"
          onChange={handleFile}
          className="hidden"
        />
        <span className="text-caption-label text-on-surface-variant">PDF, PNG, JPG, WEBP up to 10MB</span>
      </div>
      {error && <p className="text-body-sm text-destructive">{error}</p>}

      {appt.attachments?.length ? (
        <div className="flex flex-col gap-3">
          {appt.attachments.map((a) => (
            <div key={a._id} className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <span className="material-symbols-outlined text-[20px]">{ATTACHMENT_ICON[a.type] || 'description'}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-body-sm font-medium text-on-surface">{a.name}</p>
                <p className="text-caption-label capitalize text-on-surface-variant">
                  {a.type} • {formatDateTime(a.uploadedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleView(a._id)}
                disabled={viewingId === a._id}
                className="flex-shrink-0 rounded-md border border-border p-2 text-on-surface-variant transition-colors hover:bg-surface-container-high disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]">visibility</span>
              </button>
              <button
                onClick={() => handleDelete(a._id)}
                disabled={deletingId === a._id}
                className="flex-shrink-0 rounded-md border border-border p-2 text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]">delete</span>
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-body-sm text-on-surface-variant">No documents uploaded yet.</p>
      )}
    </div>
  );
}

function emptyItem() {
  return { description: '', amount: '' };
}

function InvoiceTab({ appt, onSaved }) {
  const invoice = appt.invoice;
  const [editing, setEditing] = useState(!invoice);
  const [items, setItems] = useState(invoice?.items?.length ? invoice.items.map((i) => ({ ...i })) : [emptyItem()]);
  const [dueDate, setDueDate] = useState(invoice?.dueDate ? invoice.dueDate.slice(0, 10) : '');
  const [notes, setNotes] = useState(invoice?.notes || '');
  const [saving, setSaving] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setItems(invoice?.items?.length ? invoice.items.map((i) => ({ ...i })) : [emptyItem()]);
    setDueDate(invoice?.dueDate ? invoice.dueDate.slice(0, 10) : '');
    setNotes(invoice?.notes || '');
    if (!invoice) setEditing(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoice?.totalAmount, invoice?.status]);

  const total = items.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);

  const updateItem = (i, field, value) =>
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, [field]: value } : it)));
  const addItem = () => setItems((prev) => [...prev, emptyItem()]);
  const removeItem = (i) => setItems((prev) => prev.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    setSaving(true);
    setError('');
    const cleanItems = items.filter((i) => i.description.trim() || Number(i.amount) > 0);
    try {
      const updated = await saveInvoice(appt._id, {
        items: cleanItems,
        dueDate: dueDate || undefined,
        notes,
        status: invoice?.status,
      });
      onSaved(updated);
      setEditing(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save this invoice.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (status) => {
    setStatusUpdating(true);
    setError('');
    try {
      const updated = await updateInvoiceStatus(appt._id, status);
      onSaved(updated);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update the invoice status.');
    } finally {
      setStatusUpdating(false);
    }
  };

  if (!editing && invoice) {
    return (
      <div className="flex flex-col gap-5">
        {error && <p className="text-body-sm text-destructive">{error}</p>}
        <div className="rounded-2xl border border-border bg-surface-container p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-caption-label uppercase text-on-surface-variant">Total Amount</p>
              <p className="text-stat-number text-on-surface">{formatMoney(invoice.totalAmount)}</p>
            </div>
            <label className="inline-flex items-center gap-1.5 rounded-full bg-surface py-1 pl-3 pr-2">
              <span className={`h-2 w-2 rounded-full ${INVOICE_DOT[invoice.status]}`} />
              <select
                value={invoice.status}
                disabled={statusUpdating}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="appearance-none bg-transparent text-[11px] font-bold uppercase tracking-wide text-on-surface outline-none disabled:opacity-60"
              >
                {INVOICE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4 text-body-sm">
            <div>
              <p className="text-caption-label text-on-surface-variant">Issued</p>
              <p className="font-medium text-on-surface">{formatDateShort(invoice.issuedDate)}</p>
            </div>
            <div>
              <p className="text-caption-label text-on-surface-variant">Due</p>
              <p className="font-medium text-on-surface">{invoice.dueDate ? formatDateShort(invoice.dueDate) : '—'}</p>
            </div>
            {invoice.paidAt && (
              <div className="col-span-2">
                <p className="text-caption-label text-on-surface-variant">Paid on</p>
                <p className="font-medium text-emerald-600">{formatDateTime(invoice.paidAt)}</p>
              </div>
            )}
          </div>
          <span
            className={`mt-4 inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium capitalize ${
              INVOICE_BADGE[invoice.status]
            }`}
          >
            {invoice.status}
          </span>
        </div>

        <div className="rounded-xl border border-border">
          {invoice.items.map((it, i) => (
            <div
              key={i}
              className={`flex items-center justify-between px-4 py-3 text-body-sm ${
                i !== invoice.items.length - 1 ? 'border-b border-border' : ''
              }`}
            >
              <span className="text-on-surface">{it.description || 'Item'}</span>
              <span className="font-medium text-on-surface">{formatMoney(it.amount)}</span>
            </div>
          ))}
        </div>

        {invoice.notes && (
          <div className="rounded-xl border border-border bg-surface-container p-4">
            <p className="mb-1 text-caption-label font-bold text-on-surface-variant">NOTES</p>
            <p className="text-body-sm text-on-surface">{invoice.notes}</p>
          </div>
        )}

        <button
          onClick={() => setEditing(true)}
          className="rounded-xl border border-border py-3 font-bold text-on-surface transition-colors hover:bg-surface-container"
        >
          Edit Invoice
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="text-body-sm font-medium text-on-surface-variant">Line Items</label>
          <button
            type="button"
            onClick={addItem}
            className="flex items-center gap-1 text-caption-label font-medium text-emerald-600 hover:underline"
          >
            <span className="material-symbols-outlined text-[16px]">add</span> Add item
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {items.map((it, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                value={it.description}
                onChange={(e) => updateItem(i, 'description', e.target.value)}
                placeholder="Description (e.g. Consultation fee)"
                className={`${inputClass} flex-1`}
              />
              <input
                type="number"
                min={0}
                value={it.amount}
                onChange={(e) => updateItem(i, 'amount', e.target.value)}
                placeholder="Amount"
                className={`${inputClass} w-28`}
              />
              <button
                type="button"
                onClick={() => removeItem(i)}
                className="flex flex-shrink-0 items-center justify-center rounded-md border border-border px-2 py-2 text-destructive hover:bg-destructive/10"
              >
                <span className="material-symbols-outlined text-[18px]">delete</span>
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl bg-surface-container px-4 py-3">
          <span className="text-body-sm font-medium text-on-surface-variant">Total</span>
          <span className="text-body-lg font-bold text-on-surface">{formatMoney(total)}</span>
        </div>
      </div>

      <Field label="Due date">
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
      </Field>
      <Field label="Notes">
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Payment instructions, insurance details, etc."
          className={inputClass}
        />
      </Field>

      {error && <p className="text-body-sm text-destructive">{error}</p>}
      <div className="flex gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex-1 rounded-xl bg-emerald-600 py-3 font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
        >
          {saving ? 'Saving…' : invoice ? 'Save Changes' : 'Create Invoice'}
        </button>
        {invoice && (
          <button
            onClick={() => setEditing(false)}
            className="rounded-xl border border-border px-6 py-3 font-bold text-on-surface transition-colors hover:bg-surface-container"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
