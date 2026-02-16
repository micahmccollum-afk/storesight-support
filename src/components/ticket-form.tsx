"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PriorityStars } from "@/components/priority-stars";
import { SUPPORT_TYPES } from "@/lib/constants";
import { createTicket } from "@/lib/firestore";
import { useSupportConfig } from "@/hooks/use-support-config";
import type { SupportType, TicketFormData } from "@/lib/types";
import { CheckCircle, Loader2 } from "lucide-react";

export function TicketForm() {
  const { issueTypes } = useSupportConfig();
  const [formData, setFormData] = useState<TicketFormData>({
    submitterName: "",
    company: "",
    customerEmail: "",
    hubspotId: "",
    issueType: "",
    supportType: "Support Request",
    priority: 3,
    description: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.submitterName || !formData.company || !formData.customerEmail || !formData.issueType || !formData.description) {
      setError("Please fill in all required fields.");
      return;
    }

    setSubmitting(true);
    try {
      const id = await createTicket(formData);
      setTicketId(id);
      setSubmitted(true);
    } catch (err) {
      setError("Failed to submit ticket. Please try again.");
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      submitterName: "",
      company: "",
      customerEmail: "",
      hubspotId: "",
      issueType: "",
      supportType: "Support Request",
      priority: 3,
      description: "",
    });
    setSubmitted(false);
    setTicketId(null);
    setError(null);
  };

  if (submitted) {
    return (
      <Card className="mx-auto max-w-2xl">
        <CardContent className="flex flex-col items-center gap-4 py-12">
          <CheckCircle className="h-16 w-16 text-green-500" />
          <h2 className="text-2xl font-semibold">Ticket Submitted!</h2>
          <p className="text-muted-foreground text-center">
            Your support request has been received. Our team will review it shortly.
          </p>
          <Button onClick={resetForm} variant="outline" className="mt-4">
            Submit Another Ticket
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle>Submit a Support Request</CardTitle>
        <p className="text-sm text-muted-foreground">
          Submit a request to the operations team.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Name and Priority row */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="submitterName">Your Name *</Label>
              <Input
                id="submitterName"
                value={formData.submitterName}
                onChange={(e) =>
                  setFormData((d) => ({ ...d, submitterName: e.target.value }))
                }
                placeholder="Enter your name"
              />
            </div>
            <div className="space-y-2">
              <Label>Urgency</Label>
              <div className="flex items-center gap-2">
                <PriorityStars
                  value={formData.priority}
                  onChange={(p) => setFormData((d) => ({ ...d, priority: p }))}
                  size="lg"
                />
                <span className="text-xs text-muted-foreground">
                  5 stars = urgent, 1 star = low priority
                </span>
              </div>
            </div>
          </div>

          {/* Company and Email row */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="company">Company *</Label>
              <Input
                id="company"
                value={formData.company}
                onChange={(e) =>
                  setFormData((d) => ({ ...d, company: e.target.value }))
                }
                placeholder="Company name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customerEmail">Customer Email *</Label>
              <Input
                id="customerEmail"
                type="email"
                value={formData.customerEmail}
                onChange={(e) =>
                  setFormData((d) => ({ ...d, customerEmail: e.target.value }))
                }
                placeholder="customer@example.com"
              />
            </div>
          </div>

          {/* HubSpot ID (optional) */}
          <div className="space-y-2">
            <Label htmlFor="hubspotId">HubSpot ID (optional)</Label>
            <Input
              id="hubspotId"
              value={formData.hubspotId}
              onChange={(e) =>
                setFormData((d) => ({ ...d, hubspotId: e.target.value }))
              }
              placeholder="HubSpot contact or company ID"
            />
          </div>

          {/* Support Type */}
          <div className="space-y-3">
            <Label>What type of Assistance do you Need? *</Label>
            <div className="flex flex-wrap gap-4">
              {SUPPORT_TYPES.map((type) => (
                <label key={type} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="supportType"
                    value={type}
                    checked={formData.supportType === type}
                    onChange={() =>
                      setFormData((d) => ({ ...d, supportType: type }))
                    }
                    className="h-4 w-4 accent-primary"
                  />
                  <span className="text-sm">{type}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Issue Type */}
          <div className="space-y-2">
            <Label>Issue Type *</Label>
            <Select
              value={formData.issueType}
              onValueChange={(val) =>
                setFormData((d) => ({ ...d, issueType: val }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a support type" />
              </SelectTrigger>
              <SelectContent>
                {issueTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) =>
                setFormData((d) => ({ ...d, description: e.target.value }))
              }
              placeholder="Please provide any additional support details here..."
              rows={5}
            />
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              "Submit Request"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
