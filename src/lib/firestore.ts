import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  orderBy,
  where,
  Timestamp,
  onSnapshot,
  runTransaction,
  setDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";
import type { Ticket, TicketFormData, TicketUpdate, Note } from "./types";
import { ISSUE_TYPES, TEAM_MEMBERS } from "./constants";

const TICKETS_COLLECTION = "tickets";
const COUNTERS_COLLECTION = "counters";
const CONFIG_COLLECTION = "config";
const CONFIG_DOC_ID = "settings";

const DEFAULT_ADMIN_EMAILS = ["micah.mccollum@storesight.com"];

export interface SupportConfig {
  issueTypes: string[];
  owners: string[];
  adminEmails: string[];
}

export const DEFAULT_SUPPORT_CONFIG: SupportConfig = {
  issueTypes: [...ISSUE_TYPES],
  owners: [...TEAM_MEMBERS],
  adminEmails: [...DEFAULT_ADMIN_EMAILS],
};

function toDate(val: unknown): Date {
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return new Date();
}

function ticketFromDoc(docSnap: { id: string; data: () => Record<string, unknown> }): Ticket {
  const data = docSnap.data() as Record<string, unknown>;
  return {
    id: docSnap.id,
    ticketNumber: (data.ticketNumber as string) ?? "",
    submitterName: (data.submitterName as string) ?? "",
    company: (data.company as string) ?? "",
    customerEmail: (data.customerEmail as string) ?? "",
    hubspotId: (data.hubspotId as string) ?? undefined,
    issueType: (data.issueType as string) ?? "",
    supportType: (data.supportType as string) ?? "",
    priority: (data.priority as number) ?? 3,
    status: (data.status as Ticket["status"]) ?? "New",
    owner: (data.owner as string) ?? "Unassigned",
    description: (data.description as string) ?? "",
    notes: Array.isArray(data.notes)
      ? (data.notes as Array<Record<string, unknown>>).map((n) => ({
          id: (n.id as string) ?? "",
          text: (n.text as string) ?? "",
          author: (n.author as string) ?? "",
          createdAt: toDate(n.createdAt),
        }))
      : [],
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    resolvedAt: data.resolvedAt ? toDate(data.resolvedAt) : undefined,
  };
}

async function getNextTicketNumber(): Promise<string> {
  const counterRef = doc(db, COUNTERS_COLLECTION, "ticketCounter");

  const newCount = await runTransaction(db, async (transaction) => {
    const counterDoc = await transaction.get(counterRef);
    if (!counterDoc.exists()) {
      transaction.set(counterRef, { count: 1 });
      return 1;
    }
    const current = (counterDoc.data().count as number) ?? 0;
    const next = current + 1;
    transaction.update(counterRef, { count: next });
    return next;
  });

  return `SS-${String(newCount).padStart(4, "0")}`;
}

export async function createTicket(formData: TicketFormData): Promise<string> {
  const ticketNumber = await getNextTicketNumber();
  const now = Timestamp.now();

  const docRef = await addDoc(collection(db, TICKETS_COLLECTION), {
    ticketNumber,
    submitterName: formData.submitterName,
    company: formData.company,
    customerEmail: formData.customerEmail,
    hubspotId: formData.hubspotId ?? null,
    issueType: formData.issueType,
    supportType: formData.supportType,
    priority: formData.priority,
    status: "New",
    owner: "Unassigned",
    description: formData.description,
    notes: [],
    createdAt: now,
    updatedAt: now,
    resolvedAt: null,
  });

  return docRef.id;
}

export async function getTicketById(id: string): Promise<Ticket | null> {
  const docSnap = await getDoc(doc(db, TICKETS_COLLECTION, id));
  if (!docSnap.exists()) return null;
  return ticketFromDoc(docSnap as unknown as { id: string; data: () => Record<string, unknown> });
}

export async function getAllTickets(): Promise<Ticket[]> {
  const q = query(
    collection(db, TICKETS_COLLECTION),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) =>
    ticketFromDoc(d as unknown as { id: string; data: () => Record<string, unknown> })
  );
}

export function subscribeToTickets(
  callback: (tickets: Ticket[]) => void
): Unsubscribe {
  const q = query(
    collection(db, TICKETS_COLLECTION),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snapshot) => {
    const tickets = snapshot.docs.map((d) =>
      ticketFromDoc(d as unknown as { id: string; data: () => Record<string, unknown> })
    );
    callback(tickets);
  });
}

export function subscribeToTicket(
  id: string,
  callback: (ticket: Ticket | null) => void
): Unsubscribe {
  return onSnapshot(doc(db, TICKETS_COLLECTION, id), (docSnap) => {
    if (!docSnap.exists()) {
      callback(null);
      return;
    }
    callback(
      ticketFromDoc(docSnap as unknown as { id: string; data: () => Record<string, unknown> })
    );
  });
}

export async function updateTicket(
  id: string,
  updates: TicketUpdate
): Promise<void> {
  const docRef = doc(db, TICKETS_COLLECTION, id);
  const updateData: Record<string, unknown> = {
    updatedAt: Timestamp.now(),
  };

  if (updates.status !== undefined) updateData.status = updates.status;
  if (updates.owner !== undefined) updateData.owner = updates.owner;
  if (updates.priority !== undefined) updateData.priority = updates.priority;
  if (updates.hubspotId !== undefined) updateData.hubspotId = updates.hubspotId;
  if (updates.resolvedAt !== undefined) {
    updateData.resolvedAt = updates.resolvedAt
      ? Timestamp.fromDate(updates.resolvedAt)
      : null;
  }

  await updateDoc(docRef, updateData);
}

export async function addNoteToTicket(
  ticketId: string,
  note: Omit<Note, "id" | "createdAt">
): Promise<void> {
  const ticket = await getTicketById(ticketId);
  if (!ticket) throw new Error("Ticket not found");

  const newNote = {
    id: crypto.randomUUID(),
    text: note.text,
    author: note.author,
    createdAt: Timestamp.now(),
  };

  const docRef = doc(db, TICKETS_COLLECTION, ticketId);
  await updateDoc(docRef, {
    notes: [...ticket.notes.map((n) => ({
      ...n,
      createdAt: Timestamp.fromDate(n.createdAt),
    })), newNote],
    updatedAt: Timestamp.now(),
  });
}

// ——— Support config (Issue Types & Owners) ———

const configRef = () => doc(db, CONFIG_COLLECTION, CONFIG_DOC_ID);

function configFromData(data: Record<string, unknown> | undefined): SupportConfig {
  if (!data) return DEFAULT_SUPPORT_CONFIG;
  const issueTypes = data.issueTypes as string[] | undefined;
  const owners = data.owners as string[] | undefined;
  const adminEmails = data.adminEmails as string[] | undefined;
  return {
    issueTypes: Array.isArray(issueTypes) && issueTypes.length > 0 ? issueTypes : DEFAULT_SUPPORT_CONFIG.issueTypes,
    owners: Array.isArray(owners) && owners.length > 0 ? owners : DEFAULT_SUPPORT_CONFIG.owners,
    adminEmails: Array.isArray(adminEmails) && adminEmails.length > 0 ? adminEmails : DEFAULT_SUPPORT_CONFIG.adminEmails,
  };
}

export async function getConfig(): Promise<SupportConfig> {
  const docSnap = await getDoc(configRef());
  return configFromData(docSnap.exists() ? docSnap.data() : undefined);
}

export function subscribeToConfig(callback: (config: SupportConfig) => void): Unsubscribe {
  return onSnapshot(configRef(), (docSnap) => {
    callback(configFromData(docSnap.exists() ? docSnap.data() : undefined));
  });
}

export async function updateIssueTypes(issueTypes: string[]): Promise<void> {
  const snap = await getDoc(configRef());
  const current = configFromData(snap.exists() ? snap.data() : undefined);
  await setDoc(configRef(), { ...current, issueTypes }, { merge: true });
}

export async function updateOwners(owners: string[]): Promise<void> {
  const snap = await getDoc(configRef());
  const current = configFromData(snap.exists() ? snap.data() : undefined);
  await setDoc(configRef(), { ...current, owners }, { merge: true });
}

export async function updateAdminEmails(adminEmails: string[]): Promise<void> {
  if (adminEmails.length < 1) {
    throw new Error("At least one admin email is required.");
  }
  const snap = await getDoc(configRef());
  const current = configFromData(snap.exists() ? snap.data() : undefined);
  await setDoc(configRef(), { ...current, adminEmails }, { merge: true });
}
