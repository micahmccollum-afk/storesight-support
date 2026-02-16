"use client";

import { TicketTable } from "@/components/ticket-table";
import { useTickets } from "@/hooks/use-tickets";

export default function DashboardPage() {
  const { tickets, loading } = useTickets();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Support Tickets</h1>
        <p className="text-muted-foreground">
          Monitor and manage all support requests.
        </p>
      </div>
      <TicketTable tickets={tickets} loading={loading} />
    </div>
  );
}
