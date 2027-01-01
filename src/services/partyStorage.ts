import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { PartyContact } from '../types/job';

const LOCAL_PARTIES_KEY = 'daily_job_work_parties_v1';

export type PartyPayload = Omit<PartyContact, 'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'>;

export function loadLocalParties(): PartyContact[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_PARTIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      id: String(item?.id ?? generatePartyId()),
      ownerId: String(item?.ownerId ?? 'local'),
      partyName: String(item?.partyName ?? ''),
      phone: String(item?.phone ?? ''),
      address: String(item?.address ?? ''),
      notes: String(item?.notes ?? ''),
      createdAtMs: typeof item?.createdAtMs === 'number' ? item.createdAtMs : Date.now(),
      updatedAtMs: typeof item?.updatedAtMs === 'number' ? item.updatedAtMs : Date.now(),
    }));
  } catch {
    return [];
  }
}

export function saveLocalParties(parties: PartyContact[]): void {
  try {
    window.localStorage.setItem(LOCAL_PARTIES_KEY, JSON.stringify(parties));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function generatePartyId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `party_${Date.now()}_${rand}`;
}

function partiesCollectionPath(uid: string): string {
  return `users/${uid}/parties`;
}

export function subscribeToCloudParties(
  uid: string,
  onData: (parties: PartyContact[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = partiesCollectionPath(uid);
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(500));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: PartyContact[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const createdAtMs =
          d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
        const updatedAtMs =
          d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : createdAtMs;
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? uid),
          partyName: String(d.partyName ?? ''),
          phone: String(d.phone ?? ''),
          address: String(d.address ?? ''),
          notes: String(d.notes ?? ''),
          createdAtMs,
          updatedAtMs,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createCloudParty(uid: string, payload: PartyPayload): Promise<string> {
  const id = generatePartyId();
  const path = `${partiesCollectionPath(uid)}/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      partyName: payload.partyName,
      phone: payload.phone,
      address: payload.address,
      notes: payload.notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudParty(
  uid: string,
  partyId: string,
  payload: PartyPayload
): Promise<void> {
  const path = `${partiesCollectionPath(uid)}/${partyId}`;
  try {
    await updateDoc(doc(db, path), {
      partyName: payload.partyName,
      phone: payload.phone,
      address: payload.address,
      notes: payload.notes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudParty(uid: string, partyId: string): Promise<void> {
  const path = `${partiesCollectionPath(uid)}/${partyId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
