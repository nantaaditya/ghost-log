"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

/** `compact` shows only the icon on a phone; the name stays for screen readers. */
export default function SignOutButton({ compact = false }: { compact?: boolean }) {
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut({ callbackUrl: "/signin" });
    } catch {
      setSigningOut(false);
      toast.error("Failed to sign out");
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("text-muted-foreground hover:text-foreground", compact && "h-11 min-w-11 px-0 sm:px-3.5")}
      loading={signingOut}
      onClick={handleSignOut}
    >
      <LogOut className="h-3.5 w-3.5" />
      <span className={cn(compact && "sr-only sm:not-sr-only")}>Sign out</span>
    </Button>
  );
}
