import emailjs from '@emailjs/browser';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

export type FeedbackType =
  | 'Bug Report'
  | 'Feature Request'
  | 'General Feedback';

export type FeedbackStatus = 'new' | 'resolved';

export const FEEDBACK_TYPES: FeedbackType[] = [
  'Bug Report',
  'Feature Request',
  'General Feedback',
];

export interface FeedbackItem {
  id: string;
  type: FeedbackType;
  message: string;
  email: string | null;
  route: string;
  device: string;
  uid: string | null;
  status: FeedbackStatus;
  createdAt: number;
}

function buildDeviceSummary(): string {
  if (typeof window === 'undefined') return 'unknown';
  const dims = `${window.innerWidth}×${window.innerHeight}`;
  const ua = (navigator.userAgent || '').trim();
  const shortUa = ua.length > 140 ? `${ua.slice(0, 140)}…` : ua;
  return `${dims} • ${shortUa}`;
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return Date.now();
}

export interface SubmitFeedbackInput {
  type: FeedbackType;
  message: string;
  email?: string;
}

export interface SubmitFeedbackResult {
  id: string;
  emailSent: boolean;
}

/**
 * Persists feedback to Firestore `feedback` collection first (never lost),
 * then attempts an optional EmailJS notification if VITE_EMAILJS_* env vars are set.
 */
export async function submitFeedback(
  input: SubmitFeedbackInput
): Promise<SubmitFeedbackResult> {
  const cleanMessage = input.message.trim();
  if (cleanMessage.length < 5 || cleanMessage.length > 1000) {
    throw new Error('Message must be between 5 and 1000 characters.');
  }
  if (!FEEDBACK_TYPES.includes(input.type)) {
    throw new Error('Please choose a valid feedback type.');
  }

  const replyEmail = (input.email ?? '').trim();
  const route =
    typeof window !== 'undefined' ? window.location.pathname : '/';
  const device = buildDeviceSummary();

  const ref = await addDoc(collection(db, 'feedback'), {
    type: input.type,
    message: cleanMessage,
    email: replyEmail || null,
    route,
    device,
    uid: auth.currentUser?.uid ?? null,
    status: 'new' as FeedbackStatus,
    createdAt: serverTimestamp(),
  });

  // Optional EmailJS notification (never blocks or fails the saved Firestore report)
  let emailSent = false;
  const serviceId = (
    import.meta.env.VITE_EMAILJS_SERVICE_ID as string | undefined
  )?.trim();
  const templateId = (
    import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string | undefined
  )?.trim();
  const publicKey = (
    import.meta.env.VITE_EMAILJS_PUBLIC_KEY as string | undefined
  )?.trim();

  if (serviceId && templateId && publicKey) {
    try {
      await emailjs.send(
        serviceId,
        templateId,
        {
          type: input.type,
          email: replyEmail || 'anonymous',
          route,
          device,
          message: cleanMessage,
        },
        publicKey
      );
      emailSent = true;
    } catch {
      // Firestore report is already safely stored; keep UX clean without losing report
      emailSent = false;
    }
  }

  return { id: ref.id, emailSent };
}

export async function listFeedbackItems(): Promise<FeedbackItem[]> {
  const q = query(collection(db, 'feedback'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const raw = d.data();
    const rawType = raw.type;
    const type: FeedbackType = FEEDBACK_TYPES.includes(rawType)
      ? rawType
      : 'General Feedback';
    return {
      id: d.id,
      type,
      message: typeof raw.message === 'string' ? raw.message : '',
      email: typeof raw.email === 'string' && raw.email.trim() ? raw.email : null,
      route: typeof raw.route === 'string' ? raw.route : '/',
      device: typeof raw.device === 'string' ? raw.device : 'unknown',
      uid: typeof raw.uid === 'string' ? raw.uid : null,
      status: raw.status === 'resolved' ? 'resolved' : 'new',
      createdAt: toMillis(raw.createdAt),
    };
  });
}

export async function updateFeedbackStatus(
  id: string,
  status: FeedbackStatus
): Promise<void> {
  await updateDoc(doc(db, 'feedback', id), { status });
}

export async function deleteFeedbackItem(id: string): Promise<void> {
  await deleteDoc(doc(db, 'feedback', id));
}
