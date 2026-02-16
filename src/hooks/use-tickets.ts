"use client";

import { useEffect, useState } from "react";
import { subscribeToTickets, subscribeToTicket } from "@/lib/firestore";
import type { Ticket } from "@/lib/types";

export function useTickets() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToTickets((data) => {
      setTickets(data);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  return { tickets, loading };
}

export function useTicket(id: string) {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToTicket(id, (data) => {
      setTicket(data);
      setLoading(false);
    });
    return unsubscribe;
  }, [id]);

  return { ticket, loading };
}
