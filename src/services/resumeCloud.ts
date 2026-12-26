import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { ResumeDocument } from '../types/resume';

export interface CloudResumeMeta {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  data: ResumeDocument;
}

/** Recursively strip `undefined` values so Firestore writes never reject. */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

/** Extract pure serializable ResumeDocument from the Zustand store. */
export function extractResumeDocument(source: ResumeDocument): ResumeDocument {
  return stripUndefined({
    profile: source.profile,
    education: source.education,
    sections: source.sections,
    settings: source.settings,
    totalPages: source.totalPages,
    drawerWidth: source.drawerWidth,
    inlineRuns: source.inlineRuns ?? {},
  });
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return Date.now();
}

function resumesCol(uid: string) {
  return collection(db, 'users', uid, 'resumes');
}

function resumeDocRef(uid: string, resumeId: string) {
  return doc(db, 'users', uid, 'resumes', resumeId);
}

/** Ensure `users/{uid}` exists with Google provider metadata and plain backend `plan: "free"` field. */
export async function upsertUserProfile(user: {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  provider?: string;
}): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  const payload: Record<string, unknown> = {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName ?? '',
    photoURL: user.photoURL ?? null,
    provider: user.provider ?? 'google',
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      payload.plan = 'free';
      payload.createdAt = serverTimestamp();
    }
  } catch {
    // Still attempt merge upsert if read fails while offline or before profile exists
  }

  await setDoc(userRef, payload, { merge: true });
}

export async function listCloudResumes(uid: string): Promise<CloudResumeMeta[]> {
  const q = query(resumesCol(uid), orderBy('updatedAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const raw = d.data();
    return {
      id: d.id,
      title: typeof raw.title === 'string' && raw.title.trim() ? raw.title : 'Untitled Resume',
      createdAt: toMillis(raw.createdAt),
      updatedAt: toMillis(raw.updatedAt),
      data: raw.data as ResumeDocument,
    };
  });
}

export async function getCloudResume(
  uid: string,
  resumeId: string
): Promise<CloudResumeMeta | null> {
  const snap = await getDoc(resumeDocRef(uid, resumeId));
  if (!snap.exists()) return null;
  const raw = snap.data();
  return {
    id: snap.id,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title : 'Untitled Resume',
    createdAt: toMillis(raw.createdAt),
    updatedAt: toMillis(raw.updatedAt),
    data: raw.data as ResumeDocument,
  };
}

export async function createCloudResume(
  uid: string,
  title: string,
  data: ResumeDocument
): Promise<CloudResumeMeta> {
  const cleanTitle = title.trim() || 'Untitled NIT DGP CV';
  const cleanData = extractResumeDocument(data);
  const ref = await addDoc(resumesCol(uid), {
    title: cleanTitle,
    data: cleanData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  const now = Date.now();
  return {
    id: ref.id,
    title: cleanTitle,
    createdAt: now,
    updatedAt: now,
    data: cleanData,
  };
}

export async function saveCloudResume(
  uid: string,
  resumeId: string,
  data: ResumeDocument,
  title?: string
): Promise<void> {
  const cleanData = extractResumeDocument(data);
  const payload: Record<string, unknown> = {
    data: cleanData,
    updatedAt: serverTimestamp(),
  };
  if (typeof title === 'string' && title.trim()) {
    payload.title = title.trim();
  }
  await updateDoc(resumeDocRef(uid, resumeId), payload);
}

export async function renameCloudResume(
  uid: string,
  resumeId: string,
  title: string
): Promise<void> {
  const cleanTitle = title.trim() || 'Untitled NIT DGP CV';
  await updateDoc(resumeDocRef(uid, resumeId), {
    title: cleanTitle,
    updatedAt: serverTimestamp(),
  });
}

export async function duplicateCloudResume(
  uid: string,
  source: CloudResumeMeta
): Promise<CloudResumeMeta> {
  return createCloudResume(uid, `${source.title} (Copy)`, source.data);
}

export async function deleteCloudResume(
  uid: string,
  resumeId: string
): Promise<void> {
  await deleteDoc(resumeDocRef(uid, resumeId));
}
