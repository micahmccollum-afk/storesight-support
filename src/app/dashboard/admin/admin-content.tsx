"use client";

import { useState } from "react";
import Link from "next/link";
import { useSupportConfig } from "@/hooks/use-support-config";
import { updateIssueTypes, updateOwners, updateAdminEmails } from "@/lib/firestore";
import { addAdminUserWithInvite, signOutAdmin } from "@/app/dashboard/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowLeft, Copy, Loader2, LogOut, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export function AdminContent() {
  const { issueTypes, owners, adminEmails, loading: configLoading } = useSupportConfig();
  const [newIssueType, setNewIssueType] = useState("");
  const [newOwner, setNewOwner] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingResetLink, setPendingResetLink] = useState<string | null>(null);

  const handleAddIssueType = async () => {
    const val = newIssueType.trim();
    if (!val) return;
    if (issueTypes.includes(val)) {
      toast.error("That issue type already exists.");
      return;
    }
    setSaving(true);
    try {
      await updateIssueTypes([...issueTypes, val]);
      setNewIssueType("");
      toast.success("Issue type added.");
    } catch {
      toast.error("Failed to add issue type.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveIssueType = async (item: string) => {
    setSaving(true);
    try {
      await updateIssueTypes(issueTypes.filter((t) => t !== item));
      toast.success("Issue type removed.");
    } catch {
      toast.error("Failed to remove issue type.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddOwner = async () => {
    const val = newOwner.trim();
    if (!val) return;
    if (owners.includes(val)) {
      toast.error("That owner already exists.");
      return;
    }
    setSaving(true);
    try {
      await updateOwners([...owners, val]);
      setNewOwner("");
      toast.success("Owner added.");
    } catch {
      toast.error("Failed to add owner.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveOwner = async (item: string) => {
    if (item === "Unassigned") {
      toast.error("Unassigned cannot be removed.");
      return;
    }
    setSaving(true);
    try {
      await updateOwners(owners.filter((o) => o !== item));
      toast.success("Owner removed.");
    } catch {
      toast.error("Failed to remove owner.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddAdminEmail = async () => {
    const val = newAdminEmail.trim().toLowerCase();
    if (!val) return;
    if (adminEmails.some((e) => e.trim().toLowerCase() === val)) {
      toast.error("That email is already an admin.");
      return;
    }
    setSaving(true);
    try {
      const result = await addAdminUserWithInvite(newAdminEmail.trim());
      setNewAdminEmail("");
      if (result.error) {
        toast.error(result.error);
        return;
      }
      if (result.resetLink) {
        setPendingResetLink(result.resetLink);
        toast.success("Admin added. Send them the set-password link below.");
      } else {
        toast.success("Admin added.");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to add admin.");
    } finally {
      setSaving(false);
    }
  };

  const copyResetLink = () => {
    if (!pendingResetLink) return;
    void navigator.clipboard.writeText(pendingResetLink);
    toast.success("Link copied to clipboard.");
  };

  const handleRemoveAdminEmail = async (item: string) => {
    if (adminEmails.length <= 1) {
      toast.error("At least one admin is required.");
      return;
    }
    setSaving(true);
    try {
      await updateAdminEmails(adminEmails.filter((e) => e !== item));
      toast.success("Admin removed.");
    } catch {
      toast.error("Failed to remove admin.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to tickets
        </Link>
        <form action={signOutAdmin}>
          <Button type="submit" variant="ghost" size="sm" className="text-muted-foreground">
            <LogOut className="mr-1.5 h-4 w-4" />
            Sign out
          </Button>
        </form>
      </div>

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Admin</h1>
        <p className="text-muted-foreground">
          Manage Issue Types and Owners used across the support app.
        </p>
      </div>

      {configLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Issue Types</CardTitle>
              <p className="text-sm text-muted-foreground">
                Options shown when submitting a new ticket.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="New issue type"
                  value={newIssueType}
                  onChange={(e) => setNewIssueType(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddIssueType())}
                />
                <Button
                  type="button"
                  onClick={handleAddIssueType}
                  disabled={!newIssueType.trim() || saving}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <ul className="space-y-2">
                {issueTypes.map((type) => (
                  <li
                    key={type}
                    className="flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2 text-sm"
                  >
                    <span>{type}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => handleRemoveIssueType(type)}
                      disabled={saving}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Owners</CardTitle>
              <p className="text-sm text-muted-foreground">
                Team members that can be assigned to tickets. &quot;Unassigned&quot; cannot be removed.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="New owner"
                  value={newOwner}
                  onChange={(e) => setNewOwner(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddOwner())}
                />
                <Button
                  type="button"
                  onClick={handleAddOwner}
                  disabled={!newOwner.trim() || saving}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <ul className="space-y-2">
                {owners.map((owner) => (
                  <li
                    key={owner}
                    className="flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2 text-sm"
                  >
                    <span>{owner}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive disabled:opacity-50"
                      onClick={() => handleRemoveOwner(owner)}
                      disabled={saving || owner === "Unassigned"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg">Admin users</CardTitle>
              <p className="text-sm text-muted-foreground">
                Approved emails that can access admin after entering the password. At least one is required.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  type="email"
                  placeholder="New admin email"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddAdminEmail())}
                />
                <Button
                  type="button"
                  onClick={handleAddAdminEmail}
                  disabled={!newAdminEmail.trim() || saving}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <ul className="space-y-2">
                {adminEmails.map((email) => (
                  <li
                    key={email}
                    className="flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2 text-sm"
                  >
                    <span>{email}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive disabled:opacity-50"
                      onClick={() => handleRemoveAdminEmail(email)}
                      disabled={saving || adminEmails.length <= 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}

      <Dialog open={!!pendingResetLink} onOpenChange={(open) => !open && setPendingResetLink(null)}>
        <DialogContent showCloseButton={true} className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Set password link</DialogTitle>
            <DialogDescription>
              Send this link to the new admin so they can set their password. They can sign in after that.
            </DialogDescription>
          </DialogHeader>
          {pendingResetLink && (
            <div className="flex gap-2 rounded-md border bg-muted/30 p-3">
              <code className="flex-1 truncate text-xs" title={pendingResetLink}>
                {pendingResetLink}
              </code>
              <Button type="button" variant="secondary" size="icon" onClick={copyResetLink} title="Copy link">
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          )}
          <DialogFooter showCloseButton={true}>
            <Button type="button" onClick={() => setPendingResetLink(null)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
