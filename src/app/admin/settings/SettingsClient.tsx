"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageShell } from "@/components/layout/PageShell";
import { PageHeader } from "@/components/layout/PageHeader";
import AdminNav from "@/components/admin/AdminNav";
import { toast } from "sonner";

type Props = { name: string; email: string };

// Inputs are 16px on a phone so iOS does not zoom the page when one is focused.
const CONTROL = "text-base sm:text-sm";
const SECTION = "space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6";

export default function SettingsClient({ name: initialName, email: initialEmail }: Props) {
  const [profileName, setProfileName] = useState(initialName);
  const [profileEmail, setProfileEmail] = useState(initialEmail);
  const [profilePassword, setProfilePassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const confirmMismatch = confirmPw.length > 0 && newPw !== confirmPw;

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profilePassword) {
      toast.error("Enter your current password to save changes");
      return;
    }
    setSavingProfile(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: profilePassword,
          name: profileName !== initialName ? profileName : undefined,
          email: profileEmail !== initialEmail ? profileEmail : undefined,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        toast.error(json.error ?? "Failed to update profile");
        return;
      }
      if (json.requiresRelogin) {
        toast.success("Email updated — signing you out");
        await signOut({ callbackUrl: "/signin" });
        return;
      }
      toast.success("Profile updated");
      setProfilePassword("");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSave(e: React.FormEvent) {
    e.preventDefault();
    if (newPw !== confirmPw) {
      toast.error("New passwords do not match");
      return;
    }
    setSavingPw(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      const json = await res.json();
      if (!json.success) {
        toast.error(json.error ?? "Failed to update password");
        return;
      }
      toast.success("Password updated");
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <PageShell maxWidth="2xl">
      <PageHeader title="Account Settings" />
      <AdminNav current="settings" />

      <section aria-label="Profile" className={SECTION}>
        <header className="space-y-1">
          <h2 className="text-[0.95rem] font-semibold tracking-tight">Profile</h2>
          <p className="text-[0.8rem] text-muted-foreground">Update your display name or email address.</p>
        </header>
        <form onSubmit={handleProfileSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Display name</Label>
            <Input
              id="name"
              autoComplete="name"
              className={CONTROL}
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              className={CONTROL}
              value={profileEmail}
              onChange={(e) => setProfileEmail(e.target.value)}
              required
            />
            {profileEmail !== initialEmail && (
              <p className="text-xs text-muted-foreground">Changing your email will sign you out immediately.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-current-pw">Current password</Label>
            <Input
              id="profile-current-pw"
              type="password"
              autoComplete="current-password"
              className={CONTROL}
              placeholder="Required to save changes"
              value={profilePassword}
              onChange={(e) => setProfilePassword(e.target.value)}
              required
            />
          </div>
          <Button
            type="submit"
            className="w-full sm:w-auto"
            disabled={profileName === initialName && profileEmail === initialEmail}
            loading={savingProfile}
          >
            {savingProfile ? "Saving…" : "Save profile"}
          </Button>
        </form>
      </section>

      <section aria-label="Change password" className={SECTION}>
        <header className="space-y-1">
          <h2 className="text-[0.95rem] font-semibold tracking-tight">Change password</h2>
          <p className="text-[0.8rem] text-muted-foreground">Choose a strong password (minimum 8 characters).</p>
        </header>
        <form onSubmit={handlePasswordSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="current-pw">Current password</Label>
            <Input
              id="current-pw"
              type="password"
              autoComplete="current-password"
              className={CONTROL}
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-pw">New password</Label>
            <Input
              id="new-pw"
              type="password"
              autoComplete="new-password"
              className={CONTROL}
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              required
              minLength={8}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm-pw">Confirm new password</Label>
            <Input
              id="confirm-pw"
              type="password"
              autoComplete="new-password"
              className={CONTROL}
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              aria-invalid={confirmMismatch || undefined}
              aria-describedby={confirmMismatch ? "confirm-pw-hint" : undefined}
              required
              minLength={8}
            />
            {confirmMismatch && (
              <p id="confirm-pw-hint" className="text-xs text-destructive">
                Passwords don&apos;t match.
              </p>
            )}
          </div>
          <Button type="submit" loading={savingPw} className="w-full sm:w-auto">
            {savingPw ? "Saving…" : "Update password"}
          </Button>
        </form>
      </section>
    </PageShell>
  );
}
