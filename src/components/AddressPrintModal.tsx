import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp, Printer, X } from 'lucide-react';
import {
  AddressLabelItem,
  hasPrintableSender,
  loadSenderInfo,
  saveSenderInfo,
  SenderInfo,
} from '../utils/dispatchPrint';
import { formatWeight } from '../utils/jobLogic';

type LabelSizeMode = 'compact' | 'large';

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
  isGrid,
}: {
  item: AddressLabelItem;
  sender: SenderInfo;
  showJobDetails: boolean;
  sizeMode: LabelSizeMode;
  isGrid: boolean;
}) {
  const hasJobMeta = Boolean(
    item.jobDate || item.dispatchDate || item.material || item.machine || item.quantity !== undefined || item.weight !== undefined
  );
  const showSender = hasPrintableSender(sender);
  const isLarge = sizeMode === 'large';

  return (
    <article
      className={`dispatch-label-card bg-white text-zinc-950 ${
        isGrid ? 'border border-dashed border-zinc-500' : 'border-2 border-zinc-900'
      } ${isLarge ? 'p-6 sm:p-7' : 'p-4 sm:p-5'} flex flex-col justify-between gap-4`}
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-3 border-b border-zinc-300 pb-2">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
              To
            </p>
            <h3
              className={`font-bold text-zinc-950 leading-snug break-words ${
                isLarge ? 'text-2xl' : 'text-lg'
              }`}
            >
              {item.title}
            </h3>
            {item.subtitle && (
              <p className={`text-zinc-700 font-medium ${isLarge ? 'text-base' : 'text-xs'}`}>
                Attn: {item.subtitle}
              </p>
            )}
          </div>

          {showJobDetails && item.dispatchDate && (
            <div className="text-right shrink-0">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                Dispatch
              </p>
              <p className="font-mono text-xs font-semibold text-zinc-900 tabular-nums">
                {item.dispatchDate}
              </p>
            </div>
          )}
        </div>

        <div className="min-h-[56px]">
          {item.address ? (
            <p
              className={`whitespace-pre-line text-zinc-900 leading-relaxed break-words ${
                isLarge ? 'text-lg' : 'text-sm'
              }`}
            >
              {item.address}
            </p>
          ) : (
            <p className="text-xs italic text-zinc-400">Address not added</p>
          )}
        </div>

        {item.phone && (
          <p
            className={`font-mono font-semibold text-zinc-950 tabular-nums pt-0.5 ${
              isLarge ? 'text-xl' : 'text-sm'
            }`}
          >
            <span className="font-sans text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mr-1.5">
              Mob:
            </span>
            {item.phone}
          </p>
        )}
      </div>

      {((showJobDetails && (hasJobMeta || item.notes)) || showSender) && (
        <div className="border-t border-zinc-300 pt-2.5 space-y-2 text-xs text-zinc-700">
          {showJobDetails && hasJobMeta && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums text-zinc-800">
              {item.jobDate && <span>Date: {item.jobDate}</span>}
              {item.material && <span className="font-sans">{item.material}</span>}
              {item.machine && <span>{item.machine}</span>}
              {item.quantity !== null && item.quantity !== undefined && (
                <span>{item.quantity} pcs</span>
              )}
              {item.weight !== null && item.weight !== undefined && (
                <span className="font-semibold">{formatWeight(item.weight)} g</span>
              )}
            </div>
          )}

          {showJobDetails && item.notes && (
            <p className="text-[11px] text-zinc-600 leading-snug break-words">
              Note: {item.notes}
            </p>
          )}

          {showSender && (
            <div className="pt-1.5 border-t border-dotted border-zinc-300 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[11px] text-zinc-700">
              <span className="font-semibold uppercase tracking-wider text-zinc-500 text-[10px]">
                From:
              </span>
              {sender.name && <span className="font-semibold text-zinc-900">{sender.name}</span>}
              {sender.phone && <span className="font-mono tabular-nums">{sender.phone}</span>}
              {sender.address && (
                <span className="w-full text-zinc-600 whitespace-pre-line">{sender.address}</span>
              )}
            </div>
          )}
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
  const [sizeMode, setSizeMode] = useState<LabelSizeMode>(
    labels.length > 1 ? 'compact' : 'large'
  );
  const [showJobDetails, setShowJobDetails] = useState(hasAnyJobMeta);
  const [sender, setSender] = useState<SenderInfo>(() => loadSenderInfo());
  const [senderOpen, setSenderOpen] = useState(false);

  // Sync default mode when opening with a new set of labels
  useEffect(() => {
    if (!open) return;
    setSizeMode(labels.length > 1 ? 'compact' : 'large');
    setShowJobDetails(labels.some((l) => Boolean(l.jobDate || l.material || l.machine)));
  }, [open, labels]);

  // Mark body while open so @media print isolates only the portal sheet
  useEffect(() => {
    if (!open) return;
    document.body.classList.add('printing-dispatch-labels');
    return () => {
      document.body.classList.remove('printing-dispatch-labels');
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

  const isGrid = sizeMode === 'compact' && labels.length > 1;

  const updateSender = <K extends keyof SenderInfo>(key: K, value: SenderInfo[K]) => {
    const next = { ...sender, [key]: value };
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
        <div className="bg-white dark:bg-[#171A21] w-full max-w-3xl max-h-[92vh] flex flex-col border border-zinc-300 dark:border-[#2A303D] shadow-2xl">
          {/* Amber-gold ledger header */}
          <div className="px-5 py-3.5 bg-[#FFD966] border-b border-zinc-900/15 flex items-center justify-between gap-4">
            <div>
              <h2 id="address-print-title" className="text-base font-bold text-zinc-900">
                {heading}
              </h2>
              <p className="text-xs text-zinc-800">
                {labels.length} {labels.length === 1 ? 'address slip' : 'address slips'} ready to print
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
                      { id: 'compact', label: 'Compact (2-up)' },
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
                <span>{hasPrintableSender(sender) ? 'Edit From address' : 'Add From address'}</span>
                {senderOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            {senderOpen && (
              <div className="pt-2.5 border-t border-zinc-200 dark:border-[#2A303D] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="sender-name"
                    className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1"
                  >
                    From name / shop
                  </label>
                  <input
                    id="sender-name"
                    type="text"
                    value={sender.name}
                    onChange={(e) => updateSender('name', e.target.value)}
                    placeholder="Optional shop or company name"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:bg-[#171A21] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sender-phone"
                    className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1"
                  >
                    From phone
                  </label>
                  <input
                    id="sender-phone"
                    type="tel"
                    value={sender.phone}
                    onChange={(e) => updateSender('phone', e.target.value)}
                    placeholder="Optional phone number"
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:bg-[#171A21] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400"
                  />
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
                    rows={2}
                    value={sender.address}
                    onChange={(e) => updateSender('address', e.target.value)}
                    placeholder="Saved locally and reused on every printed slip"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:bg-[#171A21] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 resize-y"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Scrollable print preview (kept neutral well + white paper slip for accurate preview) */}
          <div className="flex-1 overflow-y-auto p-5 bg-zinc-100 dark:bg-[#0F1115]">
            <div
              className={
                isGrid
                  ? 'grid grid-cols-1 sm:grid-cols-2 gap-4'
                  : 'max-w-xl mx-auto space-y-4'
              }
            >
              {labels.map((item) => (
                <LabelCard
                  key={item.id}
                  item={item}
                  sender={sender}
                  showJobDetails={showJobDetails}
                  sizeMode={sizeMode}
                  isGrid={isGrid}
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
          <div className={isGrid ? 'dispatch-label-grid' : 'dispatch-label-single-stack'}>
            {labels.map((item) => (
              <LabelCard
                key={`print-${item.id}`}
                item={item}
                sender={sender}
                showJobDetails={showJobDetails}
                sizeMode={sizeMode}
                isGrid={isGrid}
              />
            ))}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
