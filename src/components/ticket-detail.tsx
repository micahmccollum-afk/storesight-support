"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { StatusBadge } from "@/components/status-badge";
import { PriorityStars } from "@/components/priority-stars";
import { NotesSection } from "@/components/notes-section";
import { TICKET_STATUSES } from "@/lib/constants";
import { updateTicket } from "@/lib/firestore";
import { useSupportConfig } from "@/hooks/use-support-config";
import type { Ticket, TicketStatus } from "@/lib/types";
import { format } from "date-fns";
import {
  ArrowLeft,
  Building2,
  Calendar,
  Mail,
  User,
  Hash,
  Tag,
  FileText,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

interface TicketDetailProps {
  ticket: Ticket;
}

export function TicketDetail({ ticket }: TicketDetailProps) {
  const { owners } = useSupportConfig();
  const [saving, setSaving] = useState(false);

  const handleStatusChange = async (newStatus: TicketStatus) => {
    setSaving(true);
    try {
      const resolvedAt =
        newStatus === "Resolved" || newStatus === "Closed"
          ? new Date()
          : null;
      await updateTicket(ticket.id, { status: newStatus, resolvedAt });
      toast.success(`Status updated to ${newStatus}`);
    } catch {
      toast.error("Failed to update status");
    } finally {
      setSaving(false);
    }
  };

  const handleOwnerChange = async (newOwner: string) => {
    try {
      await updateTicket(ticket.id, { owner: newOwner });
      toast.success(`Assigned to ${newOwner}`);
    } catch {
      toast.error("Failed to update owner");
    }
  };

  const handlePriorityChange = async (newPriority: number) => {
    try {
      await updateTicket(ticket.id, { priority: newPriority });
      toast.success("Priority updated");
    } catch {
      toast.error("Failed to update priority");
    }
  };

  const handleHubspotChange = async (value: string) => {
    try {
      await updateTicket(ticket.id, { hubspotId: value || undefined });
      toast.success("HubSpot ID updated");
    } catch {
      toast.error("Failed to update HubSpot ID");
    }
  };

  return (
    <div className="space-y-6">
      {/* Back navigation */}
      <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors">
        <ArrowLeft className="h-4 w-4" />
        Back to tickets
      </Link>

      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{ticket.ticketNumber}</h1>
            <StatusBadge status={ticket.status} />
            {saving && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          </div>
          <p className="text-muted-foreground">
            Submitted by {ticket.submitterName} from {ticket.company}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="space-y-6 lg:col-span-2">
          {/* Description */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4" />
                Description
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {ticket.description || "No description provided."}
              </p>
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardContent className="pt-6">
              <NotesSection
                ticketId={ticket.id}
                notes={ticket.notes}
              />
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Status */}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Status</Label>
                <Select value={ticket.status} onValueChange={(v) => handleStatusChange(v as TicketStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TICKET_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Owner */}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Owner</Label>
                <Select value={ticket.owner} onValueChange={handleOwnerChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {owners.map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Priority */}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Priority</Label>
                <PriorityStars
                  value={ticket.priority}
                  onChange={handlePriorityChange}
                />
              </div>

              <Separator />

              {/* HubSpot ID */}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">HubSpot ID</Label>
                <Input
                  defaultValue={ticket.hubspotId ?? ""}
                  placeholder="Enter HubSpot ID"
                  onBlur={(e) => {
                    if (e.target.value !== (ticket.hubspotId ?? "")) {
                      handleHubspotChange(e.target.value);
                    }
                  }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Submitter:</span>
                <span className="font-medium">{ticket.submitterName}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Company:</span>
                <span className="font-medium">{ticket.company}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Email:</span>
                <a href={`mailto:${ticket.customerEmail}`} className="font-medium text-primary hover:underline">
                  {ticket.customerEmail}
                </a>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Tag className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Type:</span>
                <span className="font-medium">{ticket.supportType}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Hash className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Issue:</span>
                <span className="font-medium">{ticket.issueType}</span>
              </div>

              <Separator />

              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Created:</span>
                <span>{format(ticket.createdAt, "MMM d, yyyy 'at' h:mm a")}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Updated:</span>
                <span>{format(ticket.updatedAt, "MMM d, yyyy 'at' h:mm a")}</span>
              </div>
              {ticket.resolvedAt && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Resolved:</span>
                  <span>{format(ticket.resolvedAt, "MMM d, yyyy 'at' h:mm a")}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
