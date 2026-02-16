"use client";

import { use } from "react";
import { useTicket } from "@/hooks/use-tickets";
import { TicketDetail } from "@/components/ticket-detail";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { ticket, loading } = useTicket(id);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <h2 className="text-xl font-semibold">Ticket not found</h2>
        <p className="text-muted-foreground">
          The ticket you&apos;re looking for doesn&apos;t exist or has been removed.
        </p>
        <Link href="/dashboard">
          <Button variant="outline">Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  return <TicketDetail ticket={ticket} />;
}
