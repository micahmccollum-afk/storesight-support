"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { PriorityStars } from "@/components/priority-stars";
import { TICKET_STATUSES } from "@/lib/constants";
import { updateTicket } from "@/lib/firestore";
import { useSupportConfig } from "@/hooks/use-support-config";
import type { Ticket, TicketStatus } from "@/lib/types";
import { format } from "date-fns";
import { Search, X, ExternalLink } from "lucide-react";
import { toast } from "sonner";

interface TicketTableProps {
  tickets: Ticket[];
  loading: boolean;
}

export function TicketTable({ tickets, loading }: TicketTableProps) {
  const { owners } = useSupportConfig();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [ownerFilter, setOwnerFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<"createdAt" | "priority" | "status">("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const filteredTickets = useMemo(() => {
    let result = [...tickets];

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (t) =>
          t.ticketNumber.toLowerCase().includes(q) ||
          t.submitterName.toLowerCase().includes(q) ||
          t.company.toLowerCase().includes(q) ||
          t.customerEmail.toLowerCase().includes(q) ||
          t.issueType.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
      );
    }

    if (statusFilter !== "all") {
      result = result.filter((t) => t.status === statusFilter);
    }

    if (ownerFilter !== "all") {
      result = result.filter((t) => t.owner === ownerFilter);
    }

    result.sort((a, b) => {
      let cmp = 0;
      if (sortField === "createdAt") {
        cmp = a.createdAt.getTime() - b.createdAt.getTime();
      } else if (sortField === "priority") {
        cmp = a.priority - b.priority;
      } else if (sortField === "status") {
        cmp = a.status.localeCompare(b.status);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return result;
  }, [tickets, search, statusFilter, ownerFilter, sortField, sortDir]);

  const handleQuickStatusChange = async (ticketId: string, newStatus: TicketStatus) => {
    try {
      const resolvedAt = newStatus === "Resolved" ? new Date() : newStatus === "Closed" ? new Date() : null;
      await updateTicket(ticketId, { status: newStatus, resolvedAt });
      toast.success(`Ticket status updated to ${newStatus}`);
    } catch {
      toast.error("Failed to update ticket status");
    }
  };

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setOwnerFilter("all");
  };

  const hasActiveFilters = search || statusFilter !== "all" || ownerFilter !== "all";

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search tickets..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {TICKET_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={ownerFilter} onValueChange={setOwnerFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Owners" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Owners</SelectItem>
            {owners.map((m) => (
              <SelectItem key={m} value={m}>
                {m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="mr-1 h-4 w-4" />
            Clear
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="flex gap-4 text-sm text-muted-foreground">
        <span>{filteredTickets.length} ticket{filteredTickets.length !== 1 ? "s" : ""}</span>
        {statusFilter === "all" && (
          <>
            <span className="text-blue-600">
              {tickets.filter((t) => t.status === "New").length} new
            </span>
            <span className="text-amber-600">
              {tickets.filter((t) => t.status === "In Progress").length} in progress
            </span>
          </>
        )}
      </div>

      {/* Table */}
      <div className="rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Ticket</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Submitter</TableHead>
              <TableHead>Issue Type</TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => toggleSort("priority")}
              >
                Priority {sortField === "priority" && (sortDir === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => toggleSort("status")}
              >
                Status {sortField === "status" && (sortDir === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead>Owner</TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => toggleSort("createdAt")}
              >
                Created {sortField === "createdAt" && (sortDir === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead className="w-[60px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTickets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="py-12 text-center text-muted-foreground">
                  {hasActiveFilters
                    ? "No tickets match your filters."
                    : "No tickets yet."}
                </TableCell>
              </TableRow>
            ) : (
              filteredTickets.map((ticket) => (
                <TableRow key={ticket.id} className="group">
                  <TableCell className="font-mono text-sm font-medium">
                    {ticket.ticketNumber}
                  </TableCell>
                  <TableCell className="font-medium">{ticket.company}</TableCell>
                  <TableCell>{ticket.submitterName}</TableCell>
                  <TableCell className="max-w-[200px] truncate text-sm">
                    {ticket.issueType}
                  </TableCell>
                  <TableCell>
                    <PriorityStars value={ticket.priority} readonly size="sm" />
                  </TableCell>
                  <TableCell>
                    <Select
                      value={ticket.status}
                      onValueChange={(val) =>
                        handleQuickStatusChange(ticket.id, val as TicketStatus)
                      }
                    >
                      <SelectTrigger className="h-7 w-auto border-0 bg-transparent p-0 shadow-none">
                        <StatusBadge status={ticket.status} />
                      </SelectTrigger>
                      <SelectContent>
                        {TICKET_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-sm">{ticket.owner}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {format(ticket.createdAt, "MMM d, yyyy")}
                  </TableCell>
                  <TableCell>
                    <Link href={`/dashboard/${ticket.id}`}>
                      <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
