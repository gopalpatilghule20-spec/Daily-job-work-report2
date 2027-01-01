import { FormEvent, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  PartyContact,
  PartyContactInput,
  PartyValidationErrors,
} from '../types/job';
import { validatePartyContactInput } from '../utils/jobLogic';
import { PartyPayload } from '../services/partyStorage';

interface PartyContactModalProps {
  open: boolean;
  editingParty: PartyContact | null;
  defaultPartyName?: string;
  partySuggestions: string[];
  saving: boolean;
  onSave: (payload: PartyPayload, existingId?: string) => Promise<void>;
  onClose: () => void;
}

function buildInitial(party: PartyContact | null, defaultPartyName?: string): PartyContactInput {
  if (party) {
    return {
      partyName: party.partyName,
      phone: party.phone,
      address: party.address,
      notes: party.notes,
    };
  }
  return {
    partyName: defaultPartyName ?? '',
    phone: '',
    address: '',
    notes: '',
  };
}

export function PartyContactModal({
  open,
  editingParty,
  defaultPartyName,
  partySuggestions,
  saving,
  onSave,
  onClose,
}: PartyContactModalProps) {
  const [form, setForm] = useState<PartyContactInput>(() =>
    buildInitial(editingParty, defaultPartyName)
  );
  const [errors, setErrors] = useState<PartyValidationErrors>({});
  const [submitError, setSubmitError] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setForm(buildInitial(editingParty, defaultPartyName));
    setErrors({});
    setSubmitError('');
    const t = window.setTimeout(() => {
      if (defaultPartyName && !editingParty && phoneRef.current) {
        phoneRef.current.focus();
      } else {
        nameRef.current?.focus();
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
  }, [open, editingParty, defaultPartyName, saving, onClose]);

  if (!open) return null;

  const updateField = <K extends keyof PartyContactInput>(key: K, value: PartyContactInput[K]) => {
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
    const result = validatePartyContactInput(form);
    if (!result.valid || !result.parsed) {
      setErrors(result.errors);
      return;
    }
    try {
      await onSave(result.parsed, editingParty?.id);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save party contact.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/55 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="party-modal-title"
    >
      <div className="w-full max-w-lg bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] shadow-xl my-auto">
        <div className="flex items-center justify-between px-6 py-4 bg-[#FFD966] border-b border-zinc-900/15">
          <h2 id="party-modal-title" className="text-base font-semibold text-zinc-900">
            {editingParty ? 'Edit Party Contact' : 'Add Party Contact'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close party contact form"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="party-contact-name"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-200 mb-1.5"
                >
                  Party / Name <span className="text-red-600 dark:text-red-400">*</span>
                </label>
                <input
                  ref={nameRef}
                  id="party-contact-name"
                  type="text"
                  list="party-contact-suggestions"
                  value={form.partyName}
                  onChange={(e) => updateField('partyName', e.target.value)}
                  placeholder="e.g. murat, harshbhai"
                  maxLength={80}
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                />
                <datalist id="party-contact-suggestions">
                  {partySuggestions.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
                {errors.partyName && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.partyName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="party-contact-phone"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-200 mb-1.5"
                >
                  Phone number
                </label>
                <input
                  ref={phoneRef}
                  id="party-contact-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  maxLength={30}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
                />
                {errors.phone && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.phone}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="party-contact-address"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-200 mb-1.5"
              >
                Delivery address
              </label>
              <textarea
                id="party-contact-address"
                rows={3}
                value={form.address}
                onChange={(e) => updateField('address', e.target.value)}
                placeholder="Shop / office number, building, area, city, pincode"
                maxLength={300}
                className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 dark:focus:ring-amber-400 resize-none"
              />
              {errors.address && (
                <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.address}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="party-contact-notes"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-200 mb-1.5"
              >
                Notes / landmark
              </label>
              <input
                id="party-contact-notes"
                type="text"
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="Optional courier or delivery note"
                maxLength={200}
                className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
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
              {saving ? 'Saving...' : editingParty ? 'Save changes' : 'Save party'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
