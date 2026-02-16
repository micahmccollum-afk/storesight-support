import { TicketStatus, SupportType } from "./types";

export const ISSUE_TYPES = [
  "CS - Customer Dashboard",
  "CS - Customer Access",
  "Special Collection Request/Category Discovery",
  "CS - Customer Training",
  "Ops - Category Question (legacy \"Project Classify\")",
  "Ops - Data Quality",
  "Ops - Store List",
  "Ops - Stop Collection",
  "Ops - Category Management",
  "Ops - Brand Tagging",
  "Ops - Mistagged Locations",
  "Other",
] as const;

export const SUPPORT_TYPES: SupportType[] = [
  "Support Request",
  "Private Space Request",
  "New Custom Category Code",
];

export const TICKET_STATUSES: TicketStatus[] = [
  "New",
  "In Progress",
  "Waiting on Customer",
  "Resolved",
  "Closed",
];

export const STATUS_COLORS: Record<TicketStatus, string> = {
  New: "bg-blue-100 text-blue-800 border-blue-200",
  "In Progress": "bg-amber-100 text-amber-800 border-amber-200",
  "Waiting on Customer": "bg-purple-100 text-purple-800 border-purple-200",
  Resolved: "bg-green-100 text-green-800 border-green-200",
  Closed: "bg-gray-100 text-gray-800 border-gray-200",
};

export const PRIORITY_LABELS: Record<number, string> = {
  1: "Low",
  2: "Medium-Low",
  3: "Medium",
  4: "High",
  5: "Urgent",
};

export const PRIORITY_COLORS: Record<number, string> = {
  1: "text-gray-400",
  2: "text-yellow-400",
  3: "text-orange-400",
  4: "text-orange-500",
  5: "text-red-500",
};

export const TEAM_MEMBERS = [
  "Unassigned",
  "Jordan Matthews",
  "CS Team",
  "Ops Team",
  "Sales Team",
] as const;
