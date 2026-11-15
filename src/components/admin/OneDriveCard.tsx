"use client";

import { HardDrive } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface OneDriveCardProps {
  connected: boolean;
  /** The result of the last authorization attempt, from the callback's query string. */
  status?: string;
  connecting: boolean;
  onConnect: () => void;
}

export default function OneDriveCard({ connected, status, connecting, onConnect }: OneDriveCardProps) {
  return (
    <section aria-label="OneDrive" className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <h2 className="flex items-center gap-2 text-[0.9rem] font-semibold tracking-tight">
        <HardDrive aria-hidden="true" className="size-4 text-muted-foreground" />
        OneDrive
      </h2>

      {status === "error" && (
        <Alert variant="destructive">
          <AlertDescription>Authorization failed.</AlertDescription>
        </Alert>
      )}
      {status === "connected" && (
        <Alert>
          <AlertDescription>Connected.</AlertDescription>
        </Alert>
      )}

      <div className="flex items-center justify-between gap-3">
        <span
          className={cn(
            "inline-flex items-center gap-2 text-[0.85rem] font-medium",
            connected ? "text-primary" : "text-muted-foreground",
          )}
        >
          <span aria-hidden="true" className={cn("size-2 rounded-full", connected ? "bg-primary" : "bg-muted-foreground")} />
          {connected ? "Connected" : "Not connected"}
        </span>
        <Button size="sm" variant={connected ? "outline" : "default"} loading={connecting} onClick={onConnect}>
          {connected ? "Re-authorize" : "Connect"}
        </Button>
      </div>
    </section>
  );
}
