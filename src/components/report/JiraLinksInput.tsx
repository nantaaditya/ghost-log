"use client";

import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface JiraLinksInputProps {
  value: string[];
  onChange: (value: string[]) => void;
}

export default function JiraLinksInput({ value, onChange }: JiraLinksInputProps) {
  return (
    <div className="space-y-2">
      {value.map((link, index) => (
        <div key={index} className="flex gap-2">
          <Input
            type="url"
            enterKeyHint="done"
            aria-label={`Jira link ${index + 1}`}
            value={link}
            onChange={(event) => onChange(value.map((existing, i) => (i === index ? event.target.value : existing)))}
            placeholder="https://jira.example.com/browse/PROJ-123"
            className="flex-1 text-base sm:text-sm"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label={`Remove Jira link ${index + 1}`}
            onClick={() => onChange(value.filter((_, i) => i !== index))}
          >
            <X />
          </Button>
        </div>
      ))}
      <Button type="button" variant="ghost" size="sm" onClick={() => onChange([...value, ""])}>
        <Plus />
        Add Jira link
      </Button>
    </div>
  );
}
