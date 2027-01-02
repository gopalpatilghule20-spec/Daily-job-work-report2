import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp, Printer, RotateCcw, X } from 'lucide-react';
import {
  AddressLabelItem,
  DEFAULT_SENDER,
  loadSenderInfo,
  saveSenderInfo,
  SenderInfo,
} from '../utils/dispatchPrint';
import { formatWeight } from '../utils/jobLogic';

type LabelSizeMode = 'standard' | 'large';

interface AddressPrintModalProps {
  open: boolean;
  heading: string;
  labels: AddressLabelItem[];
  onClose: () => void;
}

function LabelCard({
  item,
  sender,
  showJobDetails,
  sizeMode,
  isMultiple,
}: {
  item: AddressLabelItem;
  sender: SenderInfo;
  showJobDetails: boolean;
  sizeMode: LabelSizeMode;
  isMultiple: boolean;
}) {
  const isLarge = sizeMode === 'large';
  const noteLines = sender.note
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const hasJobMeta = Boolean(
    item.material ||
      item.machine ||
      (item.quantity !== null && item.quantity !== undefined) ||
      (item.weight !== null && item.weight !== undefined)
  );

  return (
    <article
      className={`dispatch-label-card bg-white text-zinc-950 ${
        isMultiple
          ? 'border border-dashed border-zinc-400'
          : 'border border-zinc-400'
      } ${isLarge ? 'p-5 sm:p-6' : 'p-4 sm:p-5'}`}
    >
      {/* Top 2-column FROM | TO grid */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${isLarge ? 'gap-4' : 'gap-3'} items-stretch dispatch-label-columns`}>
        {/* Fixed FROM box */}
        <section className="rounded-md border border-zinc-800 px-3.5 py-3 flex flex-col">
          <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-700 border-b border-zinc-400 pb-1.5 mb-2.5">
            FROM:
          </p>

          <div className={`${isLarge ? 'space-y-2 text-[13px]' : 'space-y-1.5 text-[12px]'} leading-snug`}>
            {sender.name && (
              <h3
                className={`font-semibold text-zinc-950 leading-snug break-words ${
                  isLarge ? 'text-[16px]' : 'text-[14.5px]'
                }`}
              >
                {sender.name}
              </h3>
            )}

            {sender.address && (
              <p className="whitespace-pre-line text-zinc-900 uppercase tracking-[0.01em] break-words">
                {sender.address}
              </p>
            )}

            {(sender.phone || sender.email || sender.website) && (
              <div className="pt-1.5 space-y-0.5 text-zinc-900">
                {sender.phone && (
                  <p className="tabular-nums">
                    <span className="font-medium">Mob:</span>{' '}
                    <span className="font-semibold">{sender.phone}</span>
                  </p>
                )}
                {sender.email && (
                  <p className="break-all">
                    <span className="font-medium">Email:</span> {sender.email}
                  </p>
                )}
                {sender.website && (
                  <p className="break-all">
                    <span className="font-medium">Web:</span> {sender.website}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Dynamic TO box */}
        <section className="rounded-md border border-zinc-800 px-3.5 py-3 flex flex-col justify-between">
          <div className={`${isLarge ? 'space-y-1.5 text-[13px]' : 'space-y-1 text-[12px]'} leading-snug`}>
            <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-700 border-b border-zinc-400 pb-1.5 mb-2.5">
              TO:
            </p>

            <h3
              className={`font-semibold text-zinc-950 leading-snug break-words ${
                isLarge ? 'text-[17px]' : 'text-[15.5px]'
              }`}
            >
              {item.title}
            </h3>

            {item.subtitle && (
              <p className="text-zinc-800 font-medium break-words">
                Attn: {item.subtitle}
              </p>
            )}

            {item.phone && (
              <p className={`text-zinc-950 pt-0.5 tabular-nums ${isLarge ? 'text-[13.5px]' : 'text-[12.5px]'}`}>
                <span className="font-medium">Mobile:</span>{' '}
                <span className="font-semibold font-mono">{item.phone}</span>
              </p>
            )}

            <div className="pt-1">
              {item.address ? (
                <p className="whitespace-pre-line text-zinc-900 leading-relaxed break-words">
                  {item.address}
                </p>
              ) : (
                <p className="text-xs italic text-zinc-400">Address not added</p>
              )}
            </div>
          </div>

          {showJobDetails && (item.dispatchDate || hasJobMeta || item.notes) && (
            <div className="mt-4 pt-2 border-t border-zinc-300 space-y-1 text-[11px] text-zinc-800">
              {item.dispatchDate && (
                <div className="font-mono tabular-nums">
                  <span className="font-sans text-zinc-700">Dispatch:</span>{' '}
                  <span className="font-medium text-zinc-950">{item.dispatchDate}</span>
                </div>
              )}

              {hasJobMeta && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[10.5px] tabular-nums text-zinc-700">
                  {item.material && <span className="font-sans">{item.material}</span>}
                  {item.machine && <span>{item.machine}</span>}
                  {item.quantity !== null && item.quantity !== undefined && (
                    <span>{item.quantity} pcs</span>
                  )}
                  {item.weight !== null && item.weight !== undefined && (
                    <span className="font-semibold text-zinc-900">{formatWeight(item.weight)} g</span>
                  )}
                </div>
              )}

              {item.notes && (
                <p className="text-[10.5px] text-zinc-600 leading-snug break-words">
                  Job note: {item.notes}
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Bottom full-width NOTE box */}
      {noteLines.length > 0 && (
        <div className={`rounded-md border border-zinc-700 px-3.5 py-2.5 ${isLarge ? 'mt-4 text-[12px]' : 'mt-3 text-[11px]'} leading-snug text-zinc-900`}>
          {noteLines.map((line, idx) =>
            idx === 0 ? (
              <p key={idx}>
                <span className="font-bold uppercase tracking-wide mr-1">NOTE:</span>
                {line}
              </p>
            ) : (
              <p key={idx} className="mt-0.5">
                {line}
              </p>
            )
          )}
        </div>
      )}

      {/* Brand footer strip */}
      {sender.brandMark.trim() && (
        <div className="mt-3 pt-2 border-t border-zinc-800 flex items-center justify-between">
          <span
            className={`font-display font-medium tracking-[0.28em] text-zinc-950 uppercase ${
              isLarge ? 'text-2xl' : 'text-xl'
            }`}
          >
            {sender.brandMark.trim()}
          </span>
        </div>
      )}
    </article>
  );
}

export function AddressPrintModal({
  open,
  heading,
  labels,
  onClose,
}: AddressPrintModalProps) {
  const hasAnyJobMeta = labels.some((l) => Boolean(l.jobDate || l.material || l.machine));
  const [sizeMode, setSizeMode] = useState<LabelSizeMode>('standard');
  const [showJobDetails, setShowJobDetails] = useState(false);
  const [sender, setSender] = useState<SenderInfo>(() => loadSenderInfo());
  const [senderOpen, setSenderOpen] = useState(false);

  // Sync default mode when opening with a new set of labels
  useEffect(() => {
    if (!open) return;
    setSizeMode(labels.length === 1 ? 'large' : 'standard');
    setShowJobDetails(false);
  }, [open, labels]);

  // Mark body while open and force @page margin: 0 so browsers suppress default date/title/URL headers and footers
  useEffect(() => {
    if (!open) return;
    document.body.classList.add('printing-dispatch-labels');
    const styleEl = document.createElement('style');
    styleEl.id = 'dispatch-print-page-reset';
    styleEl.textContent = `
      @media print {
        @page {
          size: A4 portrait;
          margin: 0 !important;
          @top-left { content: none; }
          @top-center { content: none; }
          @top-right { content: none; }
          @bottom-left { content: none; }
          @bottom-center { content: none; }
          @bottom-right { content: none; }
        }
      }
    `;
    document.head.appendChild(styleEl);
    return () => {
      document.body.classList.remove('printing-dispatch-labels');
      styleEl.remove();
    };
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isMultiple = labels.length > 1;

  const updateSender = <K extends keyof SenderInfo>(key: K, value: SenderInfo[K]) => {
    const next = { ...sender, [key]: value };
    setSender(next);
    saveSenderInfo(next);
  };

  const resetSenderToDefault = () => {
    const next = { ...DEFAULT_SENDER };
    setSender(next);
    saveSenderInfo(next);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* Screen modal with live preview and options */}
      <div
        className="no-print fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="address-print-title"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="bg-white dark:bg-[#171A21] w-full max-w-4xl max-h-[92vh] flex flex-col border border-zinc-300 dark:border-[#2A303D] shadow-2xl">
          {/* Amber-gold ledger header */}
          <div className="px-5 py-3.5 bg-[#FFD966] border-b border-zinc-900/15 flex items-center justify-between gap-4">
            <div>
              <h2 id="address-print-title" className="text-base font-bold text-zinc-900">
                {heading}
              </h2>
              <p className="text-xs text-zinc-800">
                {labels.length} {labels.length === 1 ? 'shipping label' : 'shipping labels'} ready to print · FROM fixed, TO changes per party
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close print preview"
              className="p-1 text-zinc-800 hover:text-zinc-950 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Controls */}
          <div className="px-5 py-3 bg-zinc-50 border-b border-zinc-200 dark:bg-[#1F242E] dark:border-[#2A303D] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div
                  role="group"
                  aria-label="Label size"
                  className="inline-flex border border-zinc-300 bg-white dark:border-[#343B4A] dark:bg-[#0F1115] p-0.5"
                >
                  {(
                    [
                      { id: 'standard', label: 'Standard (2/page)' },
                      { id: 'large', label: 'Large' },
                    ] as Array<{ id: LabelSizeMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={sizeMode === opt.id}
                      onClick={() => setSizeMode(opt.id)}
                      className={`px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        sizeMode === opt.id
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {hasAnyJobMeta && (
                  <label className="inline-flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-200 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showJobDetails}
                      onChange={(e) => setShowJobDetails(e.target.checked)}
                      className="accent-zinc-900 dark:accent-amber-400 cursor-pointer"
                    />
                    <span>Include job details</span>
                  </label>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSenderOpen((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 hover:text-zinc-900 dark:text-zinc-200 dark:hover:text-amber-300 underline decoration-dotted underline-offset-4 cursor-pointer"
              >
                <span>Edit FROM &amp; Note</span>
                {senderOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            {senderOpen && (
              <div className="pt-2.5 border-t border-zinc-200 dark:border-[#2A303D] space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="sender-name"
                      className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1"
                    >
                      From company / name
                    </label>
                    <input
                      id="sender-name"
                      type="text"
                      value={sender.name}
                      onChange={(e) => updateSender('name', e.target.value)}
                      placeholder="Company or shop name"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:bg-[#171A21] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="sender-phone"
                      className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1"
                    >
                      Mob number
                    </label>
                    <input
                      id="sender-phone"
                      type="tel"
                      value={sender.phone}
                      onChange={(e) => updateSender('phone', e.target.value)}
                      placeholder="Phone number"
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:bg-[#171A21] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="sender-email"
                      className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1"
                    >
                      Email
                    </label>
                    <input
                      id="sender-email"
                      type="email"
                      value={sender.email}
                      onChange={(e) => updateSender('email', e.target.value)}
                      placeholder="Optional email"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:bg-[#171A21] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label
                        htmlFor="sender-website"
                        className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1"
                      >
                        Website
                      </label>
                      <input
                        id="sender-website"
                        type="text"
                        value={sender.website}
                        onChange={(e) => updateSender('website', e.target.value)}
                        placeholder="www.example.com"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:bg-[#171A21] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="sender-brand"
                        className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1"
                      >
                        Footer mark
                      </label>
                      <input
                        id="sender-brand"
                        type="text"
                        value={sender.brandMark}
                        onChange={(e) => updateSender('brandMark', e.target.value)}
                        placeholder="FDT"
                        className="w-full px-2.5 py-1.5 text-xs uppercase tracking-wider bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:bg-[#171A21] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="sender-address"
                      className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1"
                    >
                      From address
                    </label>
                    <textarea
                      id="sender-address"
                      rows={3}
                      value={sender.address}
                      onChange={(e) => updateSender('address', e.target.value)}
                      placeholder="Saved locally and reused on every printed slip"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:bg-[#171A21] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 resize-y"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="sender-note"
                      className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1"
                    >
                      Bottom NOTE box (one line per sentence)
                    </label>
                    <textarea
                      id="sender-note"
                      rows={2}
                      value={sender.note}
                      onChange={(e) => updateSender('note', e.target.value)}
                      placeholder="Optional unboxing / delivery instructions"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:bg-[#171A21] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 resize-y"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={resetSenderToDefault}
                    className="inline-flex items-center gap-1.5 text-xs text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset to default FROM &amp; Note</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Scrollable print preview (kept neutral well + white paper slip for accurate preview) */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-zinc-100 dark:bg-[#0F1115]">
            <div className={`${sizeMode === 'large' ? 'max-w-3xl' : 'max-w-2xl'} mx-auto space-y-5`}>
              {labels.map((item) => (
                <LabelCard
                  key={item.id}
                  item={item}
                  sender={sender}
                  showJobDetails={showJobDetails}
                  sizeMode={sizeMode}
                  isMultiple={isMultiple}
                />
              ))}
            </div>
          </div>

          {/* Footer actions */}
          <div className="px-5 py-3 bg-white border-t border-zinc-200 dark:bg-[#1F242E] dark:border-[#2A303D] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-zinc-700 border border-zinc-300 bg-white hover:bg-zinc-50 dark:text-zinc-200 dark:border-[#343B4A] dark:bg-[#171A21] dark:hover:bg-[#282E3B] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-[#FFD966] dark:text-zinc-950 dark:hover:bg-amber-300 cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print</span>
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated print-only portal so only these clean slips print */}
      {createPortal(
        <div className="dispatch-print-portal" aria-hidden="true">
          {Array.from(
            { length: Math.ceil(labels.length / (sizeMode === 'large' ? 1 : 2)) },
            (_, pageIdx) => {
              const perPage = sizeMode === 'large' ? 1 : 2;
              const pageLabels = labels.slice(pageIdx * perPage, pageIdx * perPage + perPage);
              return (
                <div key={`print-page-${pageIdx}`} className="dispatch-print-page">
                  {pageLabels.map((item) => (
                    <LabelCard
                      key={`print-${item.id}`}
                      item={item}
                      sender={sender}
                      showJobDetails={showJobDetails}
                      sizeMode={sizeMode}
                      isMultiple={isMultiple}
                    />
                  ))}
                </div>
              );
            }
          )}
        </div>,
        document.body
      )}
    </>
  );
}
