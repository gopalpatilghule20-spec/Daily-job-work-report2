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
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DispatchStatus, JobWorkRecord } from '../types/job';

const LOCAL_STORAGE_KEY = 'daily_job_work_report_v1';

export type JobPayload = Omit<JobWorkRecord, 'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'>;

export function loadLocalJobs(): JobWorkRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const filtered = parsed.filter(
      (item) => !(typeof item?.id === 'string' && item.id.startsWith('seed-'))
    );
    const normalized: JobWorkRecord[] = filtered.map((item) => ({
      ...item,
      quantity: typeof item?.quantity === 'number' ? item.quantity : null,
      weight: typeof item?.weight === 'number' && item.weight > 0 ? item.weight : null,
      dispatchDate: typeof item?.dispatchDate === 'string' ? item.dispatchDate : '',
      dispatch: item?.dispatch === 'pending' ? 'pending' : 'done',
      notes: typeof item?.notes === 'string' ? item.notes : '',
    }));
    if (filtered.length !== parsed.length) {
      saveLocalJobs(normalized);
    }
    return normalized;
  } catch {
    return [];
  }
}

export function saveLocalJobs(jobs: JobWorkRecord[]): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(jobs));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function generateJobId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `job_${Date.now()}_${rand}`;
}

function jobsCollectionPath(uid: string): string {
  return `users/${uid}/jobs`;
}

export function subscribeToCloudJobs(
  uid: string,
  onData: (jobs: JobWorkRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = jobsCollectionPath(uid);
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(500));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: JobWorkRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const createdAtMs =
          d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
        const updatedAtMs =
          d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : createdAtMs;
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? uid),
          date: String(d.date ?? ''),
          name: String(d.name ?? ''),
          partyName: String(d.partyName ?? ''),
          material: String(d.material ?? ''),
          quantity: typeof d.quantity === 'number' ? d.quantity : null,
          machine: String(d.machine ?? ''),
          weight: typeof d.weight === 'number' && d.weight > 0 ? d.weight : null,
          dispatchDate: typeof d.dispatchDate === 'string' ? d.dispatchDate : '',
          dispatch: d.dispatch === 'pending' ? 'pending' : 'done',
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

export async function createCloudJob(uid: string, payload: JobPayload): Promise<string> {
  const id = generateJobId();
  const path = `${jobsCollectionPath(uid)}/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      date: payload.date,
      name: payload.name,
      partyName: payload.partyName,
      material: payload.material,
      quantity: payload.quantity,
      machine: payload.machine,
      weight: payload.weight,
      dispatchDate: payload.dispatchDate,
      dispatch: payload.dispatch,
      notes: payload.notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudJob(
  uid: string,
  jobId: string,
  payload: JobPayload
): Promise<void> {
  const path = `${jobsCollectionPath(uid)}/${jobId}`;
  try {
    await updateDoc(doc(db, path), {
      date: payload.date,
      name: payload.name,
      partyName: payload.partyName,
      material: payload.material,
      quantity: payload.quantity,
      machine: payload.machine,
      weight: payload.weight,
      dispatchDate: payload.dispatchDate,
      dispatch: payload.dispatch,
      notes: payload.notes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleCloudDispatch(
  uid: string,
  jobId: string,
  dispatch: DispatchStatus
): Promise<void> {
  const path = `${jobsCollectionPath(uid)}/${jobId}`;
  try {
    await updateDoc(doc(db, path), {
      dispatch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudJob(uid: string, jobId: string): Promise<void> {
  const path = `${jobsCollectionPath(uid)}/${jobId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchImportJobsToCloud(
  uid: string,
  rows: JobPayload[]
): Promise<number> {
  const colPath = jobsCollectionPath(uid);
  const chunkSize = 400;
  let total = 0;

  try {
    for (let i = 0; i < rows.length; i += chunkSize) {
      const batch = writeBatch(db);
      const slice = rows.slice(i, i + chunkSize);
      for (const row of slice) {
        const id = generateJobId() + `_${total}`;
        const ref = doc(db, colPath, id);
        batch.set(ref, {
          ownerId: uid,
          date: row.date,
          name: row.name,
          partyName: row.partyName,
          material: row.material,
          quantity: row.quantity,
          machine: row.machine,
          weight: row.weight,
          dispatchDate: row.dispatchDate,
          dispatch: row.dispatch,
          notes: row.notes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        total += 1;
      }
      await batch.commit();
    }
    return total;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, colPath);
  }
}
