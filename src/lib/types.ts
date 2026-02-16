export interface Note {
  id: string;
  text: string;
  author: string;
  createdAt: Date;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  submitterName: string;
  company: string;
  customerEmail: string;
  hubspotId?: string;
  issueType: string;
  supportType: string;
  priority: number;
  status: TicketStatus;
  owner: string;
  description: string;
  notes: Note[];
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
}

export type TicketStatus =
  | "New"
  | "In Progress"
  | "Waiting on Customer"
  | "Resolved"
  | "Closed";

export type SupportType =
  | "Support Request"
  | "Private Space Request"
  | "New Custom Category Code";

export interface TicketFormData {
  submitterName: string;
  company: string;
  customerEmail: string;
  hubspotId?: string;
  issueType: string;
  supportType: SupportType;
  priority: number;
  description: string;
}

export interface TicketUpdate {
  status?: TicketStatus;
  owner?: string;
  priority?: number;
  hubspotId?: string;
  resolvedAt?: Date | null;
}
