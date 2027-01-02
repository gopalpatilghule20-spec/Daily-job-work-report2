import { JobWorkRecord, PartyContact } from '../types/job';

export interface SenderInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  note: string;
  brandMark: string;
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

export const DEFAULT_SENDER: SenderInfo = {
  name: 'Four Dots Technology',
  address:
    'Plot No-36/A, NILKANTH INDUSTRIAL CO-OP SOCIETY, VED ROAD,\nKATARGAM, SURAT-295004,\nGUJARAT, INDIA',
  phone: '9586912171',
  email: '',
  website: 'www.make3d.in',
  note:
    'Please Record Video while unboxing, Without video we can not claim damage of 3d printed part.\n- If any issue in parcel then report within 2 Days of delivery to sales person.',
  brandMark: 'FDT',
};

export const EMPTY_SENDER: SenderInfo = {
  name: '',
  address: '',
  phone: '',
  email: '',
  website: '',
  note: '',
  brandMark: '',
};

const LOCAL_SENDER_KEY = 'daily_job_work_sender_v2';
const LEGACY_DEFAULT_SENDER_NAME = 'EKA Resin (Four Dots Technology)';
const LEGACY_DEFAULT_SENDER_PHONE = '96241 75319';
const LEGACY_DEFAULT_SENDER_EMAIL = 'info.ekaservice@gmail.com';
const LEGACY_DEFAULT_SENDER_NOTES = [
  'Please Record Video while unboxing, Without video we can not claim damage/replacement of resin bottles or other spares.\n- If any issue in parcel then report within 2 Days of delivery to above number.',
  'Please Record Video while unboxing, Without video we can not claim damage of 3d printed part.\n- If any issue in parcel then report within 2 Days of delivery to above number.',
];

export function loadSenderInfo(): SenderInfo {
  try {
    const raw = window.localStorage.getItem(LOCAL_SENDER_KEY);
    if (!raw) return { ...DEFAULT_SENDER };
    const parsed = JSON.parse(raw);
    const savedName = typeof parsed?.name === 'string' ? parsed.name : DEFAULT_SENDER.name;
    const savedPhone = typeof parsed?.phone === 'string' ? parsed.phone : DEFAULT_SENDER.phone;
    const savedEmail = typeof parsed?.email === 'string' ? parsed.email : DEFAULT_SENDER.email;
    const savedNote = typeof parsed?.note === 'string' ? parsed.note : DEFAULT_SENDER.note;
    return {
      name: savedName === LEGACY_DEFAULT_SENDER_NAME ? DEFAULT_SENDER.name : savedName,
      address: typeof parsed?.address === 'string' ? parsed.address : DEFAULT_SENDER.address,
      phone: savedPhone === LEGACY_DEFAULT_SENDER_PHONE ? DEFAULT_SENDER.phone : savedPhone,
      email: savedEmail === LEGACY_DEFAULT_SENDER_EMAIL ? '' : savedEmail,
      website: typeof parsed?.website === 'string' ? parsed.website : DEFAULT_SENDER.website,
      note: LEGACY_DEFAULT_SENDER_NOTES.includes(savedNote) ? DEFAULT_SENDER.note : savedNote,
      brandMark: typeof parsed?.brandMark === 'string' ? parsed.brandMark : DEFAULT_SENDER.brandMark,
    };
  } catch {
    return { ...DEFAULT_SENDER };
  }
}

export function saveSenderInfo(sender: SenderInfo): void {
  try {
    window.localStorage.setItem(LOCAL_SENDER_KEY, JSON.stringify(sender));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function hasPrintableSender(sender: Pick<SenderInfo, 'name' | 'phone' | 'address' | 'email' | 'website'>): boolean {
  return Boolean(
    sender.name.trim() ||
      sender.phone.trim() ||
      sender.address.trim() ||
      sender.email.trim() ||
      sender.website.trim()
  );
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
