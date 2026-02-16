"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { addNoteToTicket } from "@/lib/firestore";
import type { Note } from "@/lib/types";
import { format } from "date-fns";
import { MessageSquare, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface NotesSectionProps {
  ticketId: string;
  notes: Note[];
}

export function NotesSection({ ticketId, notes }: NotesSectionProps) {
  const [authorName, setAuthorName] = useState("");
  const [newNote, setNewNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAddNote = async () => {
    if (!newNote.trim() || !authorName.trim()) return;
    setSubmitting(true);
    try {
      await addNoteToTicket(ticketId, {
        text: newNote.trim(),
        author: authorName.trim(),
      });
      setNewNote("");
      toast.success("Note added");
    } catch {
      toast.error("Failed to add note");
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleAddNote();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-muted-foreground" />
        <h3 className="font-semibold">Internal Notes</h3>
        <span className="text-sm text-muted-foreground">({notes.length})</span>
      </div>

      {/* Add Note */}
      <div className="space-y-2">
        <Input
          value={authorName}
          onChange={(e) => setAuthorName(e.target.value)}
          placeholder="Your name"
        />
        <Textarea
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add an internal note... (Cmd+Enter to submit)"
          rows={3}
        />
        <div className="flex justify-end">
          <Button
            size="sm"
            onClick={handleAddNote}
            disabled={!newNote.trim() || !authorName.trim() || submitting}
          >
            {submitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            Add Note
          </Button>
        </div>
      </div>

      <Separator />

      {/* Notes list */}
      {notes.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">
          No internal notes yet.
        </p>
      ) : (
        <div className="space-y-3">
          {[...notes].reverse().map((note) => (
            <div key={note.id} className="rounded-lg border bg-muted/30 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{note.author}</span>
                <span className="text-xs text-muted-foreground">
                  {format(note.createdAt, "MMM d, yyyy 'at' h:mm a")}
                </span>
              </div>
              <p className="mt-1 text-sm whitespace-pre-wrap">{note.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
