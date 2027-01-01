import { FormEvent, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  DispatchStatus,
  JobValidationErrors,
  JobWorkInput,
  JobWorkRecord,
} from '../types/job';
import {
  displayDateToIso,
  getDispatchCountdown,
  getTodayDisplayDate,
  isoToDisplayDate,
  validateJobInput,
} from '../utils/jobLogic';
import { JobPayload } from '../services/jobStorage';

interface JobFormModalProps {
  open: boolean;
  editingJob: JobWorkRecord | null;
  focusField?: 'name' | 'weight';
  defaultDate?: string;
  suggestions: {
    names: string[];
    parties: string[];
    materials: string[];
    machines: string[];
  };
  saving: boolean;
  onSave: (payload: JobPayload, existingId?: string) => Promise<void>;
  onClose: () => void;
}

function buildInitialInput(job: JobWorkRecord | null, defaultDate?: string): JobWorkInput {
  if (job) {
    return {
      date: job.date,
      name: job.name,
      partyName: job.partyName,
      material: job.material,
      quantity: job.quantity !== null ? String(job.quantity) : '',
      machine: job.machine,
      weight: job.weight !== null && job.weight > 0 ? String(job.weight) : '',
      dispatchDate: job.dispatchDate ?? '',
      dispatch: job.dispatch,
      notes: job.notes,
    };
  }
  return {
    date: defaultDate || getTodayDisplayDate(),
    name: '',
    partyName: '',
    material: '',
    quantity: '',
    machine: 'gtmax',
    weight: '',
    dispatchDate: '',
    dispatch: 'pending',
    notes: '',
  };
}

export function JobFormModal({
  open,
  editingJob,
  focusField = 'name',
  defaultDate,
  suggestions,
  saving,
  onSave,
  onClose,
}: JobFormModalProps) {
  const [form, setForm] = useState<JobWorkInput>(() => buildInitialInput(editingJob, defaultDate));
  const [errors, setErrors] = useState<JobValidationErrors>({});
  const [submitError, setSubmitError] = useState<string>('');
  const nameInputRef = useRef<HTMLInputElement>(null);
  const weightInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setForm(buildInitialInput(editingJob, defaultDate));
    setErrors({});
    setSubmitError('');
    const t = window.setTimeout(() => {
      if (editingJob && focusField === 'weight' && weightInputRef.current) {
        weightInputRef.current.focus();
      } else {
        nameInputRef.current?.focus();
      }
    }, 30);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, editingJob, focusField, defaultDate, saving, onClose]);

  if (!open) return null;

  const isEditing = Boolean(editingJob);

  const updateField = <K extends keyof JobWorkInput>(key: K, value: JobWorkInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    const inputToValidate: JobWorkInput = isEditing
      ? form
      : { ...form, weight: '', dispatch: 'pending' };
    const result = validateJobInput(inputToValidate, { allowBlankWeight: true });
    if (!result.valid || !result.parsed) {
      setErrors(result.errors);
      return;
    }
    try {
      await onSave(result.parsed, editingJob?.id);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save job entry.');
    }
  };

  const isoDate = displayDateToIso(form.date);
  const isoDispatchDate = displayDateToIso(form.dispatchDate);
  const dispatchCountdown =
    form.dispatchDate && (!isEditing || form.dispatch === 'pending')
      ? getDispatchCountdown(form.dispatchDate)
      : null;

  const countdownToneClass =
    dispatchCountdown?.tone === 'overdue'
      ? 'text-red-600 dark:text-red-400 font-medium'
      : dispatchCountdown?.tone === 'today' || dispatchCountdown?.tone === 'soon'
        ? 'text-amber-700 dark:text-amber-400 font-medium'
        : 'text-zinc-600 dark:text-zinc-400';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/55 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-form-title"
    >
      <div className="w-full max-w-xl bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] shadow-xl my-auto">
        <div className="flex items-center justify-between px-6 py-4 bg-[#FFD966] border-b border-zinc-900/15">
          <h2 id="job-form-title" className="text-base font-semibold text-zinc-900">
            {isEditing ? 'Edit Job Entry' : 'Add Job Entry'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close job entry form"
            className="p-1.5 text-zinc-800 hover:bg-black/10 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="p-6 space-y-4">
            {submitError && (
              <div
                role="alert"
                className="px-3.5 py-2.5 text-sm text-red-800 bg-red-50 border border-red-200 dark:text-red-200 dark:bg-red-950/50 dark:border-red-900"
              >
                {submitError}
              </div>
            )}

            {/* Dates row: Job Date + Job Dispatch Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="job-date-picker"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-200 mb-1.5"
                >
                  Job Date <span className="text-red-600 dark:text-red-400">*</span>
                </label>
                <input
                  id="job-date-picker"
                  type="date"
                  value={isoDate}
                  onChange={(e) => {
                    const nextDisplay = isoToDisplayDate(e.target.value);
                    updateField('date', nextDisplay);
                  }}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-zinc-300 text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                />
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                  Sheet format: {form.date || 'DD-MM-YY'}
                </p>
                {errors.date && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.date}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-baseline justify-between mb-1.5">
                  <label
                    htmlFor="job-dispatch-date-picker"
                    className="block text-xs font-medium text-zinc-700 dark:text-zinc-200"
                  >
                    Job Dispatch Date
                  </label>
                  {form.dispatchDate && (
                    <button
                      type="button"
                      onClick={() => updateField('dispatchDate', '')}
                      className="text-[11px] text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  id="job-dispatch-date-picker"
                  type="date"
                  min={isoDate || undefined}
                  value={isoDispatchDate}
                  onChange={(e) => {
                    const nextDisplay = isoToDisplayDate(e.target.value);
                    updateField('dispatchDate', nextDisplay);
                  }}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-zinc-300 text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                />
                {dispatchCountdown ? (
                  <p
                    data-testid="modal-dispatch-countdown"
                    className={`mt-1 text-xs tabular-nums ${countdownToneClass}`}
                  >
                    {dispatchCountdown.label} ({form.dispatchDate})
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    {form.dispatchDate
                      ? `Sheet format: ${form.dispatchDate}`
                      : 'Optional · shows days remaining'}
                  </p>
                )}
                {errors.dispatchDate && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.dispatchDate}
                  </p>
                )}
              </div>
            </div>

            {/* Name & Party row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="job-name"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-200 mb-1.5"
                >
                  Name <span className="text-red-600 dark:text-red-400">*</span>
                </label>
                <input
                  ref={nameInputRef}
                  id="job-name"
                  type="text"
                  list="job-names-list"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="e.g. harshbhai"
                  maxLength={80}
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                />
                <datalist id="job-names-list">
                  {suggestions.names.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
                {errors.name && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="job-party"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-200 mb-1.5"
                >
                  Party name
                </label>
                <input
                  id="job-party"
                  type="text"
                  list="job-parties-list"
                  value={form.partyName}
                  onChange={(e) => updateField('partyName', e.target.value)}
                  placeholder="Optional (e.g. murat, cuban)"
                  maxLength={80}
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                />
                <datalist id="job-parties-list">
                  {suggestions.parties.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
                {errors.partyName && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.partyName}
                  </p>
                )}
              </div>
            </div>

            {/* Production details row: Material, Machine, Quantity */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="job-material"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-200 mb-1.5"
                >
                  Material <span className="text-red-600 dark:text-red-400">*</span>
                </label>
                <input
                  id="job-material"
                  type="text"
                  list="job-materials-list"
                  value={form.material}
                  onChange={(e) => updateField('material', e.target.value)}
                  placeholder="e.g. grey, green"
                  maxLength={60}
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                />
                <datalist id="job-materials-list">
                  {suggestions.materials.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
                {errors.material && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.material}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="job-machine"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-200 mb-1.5"
                >
                  Machine <span className="text-red-600 dark:text-red-400">*</span>
                </label>
                <input
                  id="job-machine"
                  type="text"
                  list="job-machines-list"
                  value={form.machine}
                  onChange={(e) => updateField('machine', e.target.value)}
                  placeholder="gtmax, xle, x1"
                  maxLength={40}
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                />
                <datalist id="job-machines-list">
                  {suggestions.machines.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
                {errors.machine && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.machine}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="job-quantity"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-200 mb-1.5"
                >
                  Quantity
                </label>
                <input
                  id="job-quantity"
                  type="number"
                  step="any"
                  min="0"
                  value={form.quantity}
                  onChange={(e) => updateField('quantity', e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                />
                {errors.quantity && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.quantity}
                  </p>
                )}
              </div>
            </div>

            {/* Post-production fields shown only when editing an existing job (after part is ready) */}
            {isEditing && (
              <div className="pt-4 border-t border-zinc-200 dark:border-[#2A303D] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="job-weight"
                    className="block text-xs font-medium text-zinc-700 dark:text-zinc-200 mb-1.5"
                  >
                    Weight (g)
                  </label>
                  <input
                    ref={weightInputRef}
                    id="job-weight"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={form.weight}
                    onChange={(e) => updateField('weight', e.target.value)}
                    placeholder="Enter once part is ready"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                  />
                  {errors.weight && (
                    <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.weight}
                    </p>
                  )}
                </div>

                <div>
                  <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-200 mb-1.5">
                    Dispatch status
                  </span>
                  <div className="inline-flex border border-zinc-300 bg-zinc-50 dark:border-[#343B4A] dark:bg-[#0F1115] p-0.5">
                    {(['done', 'pending'] as DispatchStatus[]).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => updateField('dispatch', status)}
                        className={`px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          form.dispatch === status
                            ? status === 'done'
                              ? 'bg-emerald-700 text-white'
                              : 'bg-amber-600 text-white'
                            : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                        }`}
                      >
                        {status === 'done' ? 'Done' : 'Pending'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="job-notes"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-200 mb-1.5"
              >
                Notes
              </label>
              <textarea
                id="job-notes"
                rows={2}
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="Optional remarks or finishing instructions"
                maxLength={300}
                className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 resize-none"
              />
              {errors.notes && (
                <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.notes}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 px-6 py-3.5 bg-zinc-50 border-t border-zinc-200 dark:bg-[#1F242E] dark:border-[#2A303D]">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-zinc-700 bg-white border border-zinc-300 hover:bg-zinc-50 dark:text-zinc-200 dark:bg-[#171A21] dark:border-[#343B4A] dark:hover:bg-[#282E3B] transition-colors disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-[#FFD966] dark:text-zinc-950 dark:hover:bg-amber-300 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Add job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
