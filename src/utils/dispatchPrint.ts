import { JobWorkRecord, PartyContact } from '../types/job';

export interface SenderInfo {
  name: string;
  phone: string;
  address: string;
}

export interface AddressLabelItem {
  id: string;
  title: string;
  subtitle?: string;
  phone: string;
  address: string;
  jobDate?: string;
  dispatchDate?: string;
  material?: string;
  machine?: string;
  quantity?: number | null;
  weight?: number | null;
  notes?: string;
}

export const EMPTY_SENDER: SenderInfo = {
  name: '',
  phone: '',
  address: '',
};

const LOCAL_SENDER_KEY = 'daily_job_work_sender_v1';

export function loadSenderInfo(): SenderInfo {
  try {
    const raw = window.localStorage.getItem(LOCAL_SENDER_KEY);
    if (!raw) return { ...EMPTY_SENDER };
    const parsed = JSON.parse(raw);
    return {
      name: typeof parsed?.name === 'string' ? parsed.name : '',
      phone: typeof parsed?.phone === 'string' ? parsed.phone : '',
      address: typeof parsed?.address === 'string' ? parsed.address : '',
    };
  } catch {
    return { ...EMPTY_SENDER };
  }
}

export function saveSenderInfo(sender: SenderInfo): void {
  try {
    window.localStorage.setItem(LOCAL_SENDER_KEY, JSON.stringify(sender));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function hasPrintableSender(sender: SenderInfo): boolean {
  return Boolean(sender.name.trim() || sender.phone.trim() || sender.address.trim());
}

export function buildJobAddressLabel(
  job: JobWorkRecord,
  contact?: PartyContact | null
): AddressLabelItem {
  const partyTitle = contact?.partyName?.trim() || job.partyName.trim() || job.name.trim();
  const operatorName = job.name.trim();
  const showSubtitle =
    operatorName && operatorName.toLowerCase() !== partyTitle.toLowerCase()
      ? operatorName
      : undefined;

  return {
    id: `job-${job.id}`,
    title: partyTitle,
    subtitle: showSubtitle,
    phone: contact?.phone?.trim() ?? '',
    address: contact?.address?.trim() ?? '',
    jobDate: job.date,
    dispatchDate: job.dispatchDate,
    material: job.material,
    machine: job.machine,
    quantity: job.quantity,
    weight: job.weight,
    notes: job.notes,
  };
}

export function buildPartyAddressLabel(party: PartyContact): AddressLabelItem {
  return {
    id: `party-${party.id}`,
    title: party.partyName.trim(),
    phone: party.phone.trim(),
    address: party.address.trim(),
    notes: party.notes.trim(),
  };
}
