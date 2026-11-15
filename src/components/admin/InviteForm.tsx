"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function InviteForm() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [inviting, setInviting] = useState(false);

  async function handleInvite(event: React.FormEvent) {
    event.preventDefault();
    setInviting(true);
    try {
      const res = await fetch("/api/admin/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(`Invite sent to ${email}`);
        setEmail("");
        setName("");
      } else {
        toast.error(json.error ?? "Failed to send invite");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setInviting(false);
    }
  }

  return (
    <section aria-label="Invite member" className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <h2 className="flex items-center gap-2 text-[0.9rem] font-semibold tracking-tight">
        <UserPlus aria-hidden="true" className="size-4 text-muted-foreground" />
        Invite member
      </h2>
      <form onSubmit={handleInvite} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="invite-name">Name</Label>
            <Input
              id="invite-name"
              placeholder="e.g. Budi"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="text-base sm:text-sm"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invite-email">Email</Label>
            <Input
              id="invite-email"
              type="email"
              placeholder="budi@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="text-base sm:text-sm"
              required
            />
          </div>
        </div>
        <Button type="submit" size="sm" loading={inviting}>
          {inviting ? "Sending…" : "Send invite"}
        </Button>
      </form>
    </section>
  );
}
