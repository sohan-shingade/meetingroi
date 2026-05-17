"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Webhook {
  id: string;
  url: string;
  events: string[];
  active: boolean | null;
  createdAt: string;
}

const AVAILABLE_EVENTS = [
  "meeting.synced",
  "rating.created",
  "report.generated",
] as const;

interface WebhooksFormProps {
  webhooks: Webhook[];
}

export function WebhooksForm({ webhooks: initialWebhooks }: WebhooksFormProps) {
  const [hooks, setHooks] = useState<Webhook[]>(initialWebhooks);
  const [url, setUrl] = useState("");
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [newSecret, setNewSecret] = useState<string | null>(null);

  const toggleEvent = (event: string) => {
    setSelectedEvents((prev) =>
      prev.includes(event) ? prev.filter((e) => e !== event) : [...prev, event]
    );
  };

  const createWebhook = async () => {
    if (!url.trim() || selectedEvents.length === 0 || submitting) return;
    setSubmitting(true);
    setNewSecret(null);

    try {
      const res = await fetch("/api/webhooks/outgoing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), events: selectedEvents }),
      });
      if (!res.ok) throw new Error("Failed to create");
      const hook = await res.json();
      setHooks((prev) => [...prev, hook]);
      setNewSecret(hook.secret);
      setUrl("");
      setSelectedEvents([]);
    } catch {
      // silently fail
    } finally {
      setSubmitting(false);
    }
  };

  const deleteWebhook = async (id: string) => {
    const previous = hooks;
    setHooks((prev) => prev.filter((h) => h.id !== id));

    try {
      const res = await fetch(`/api/webhooks/outgoing?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
    } catch {
      setHooks(previous);
    }
  };

  return (
    <div className="space-y-4">
      {hooks.map((hook) => (
        <div
          key={hook.id}
          className="flex items-center gap-3 group border border-[#1e1e3a] px-3 py-3 bg-[#0a0a18]"
        >
          <div className="flex-1 min-w-0">
            <p
              className="text-sm text-[#c0c0d0] truncate"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {hook.url}
            </p>
            <div className="flex gap-1.5 mt-1.5 flex-wrap">
              {hook.events.map((event) => (
                <span
                  key={event}
                  className="text-[10px] text-[#34d399] border border-[#34d399]/30 px-1.5 py-0.5"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {event}
                </span>
              ))}
              <span
                className={cn(
                  "text-[10px] border px-1.5 py-0.5",
                  hook.active
                    ? "text-[#34d399] border-[#34d399]/30"
                    : "text-[#5a5a72] border-[#1e1e3a]"
                )}
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {hook.active ? "ACTIVE" : "INACTIVE"}
              </span>
            </div>
          </div>
          <button
            onClick={() => deleteWebhook(hook.id)}
            className="opacity-0 group-hover:opacity-100 text-[#5a5a72] hover:text-red-400 transition-opacity flex-shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}

      {hooks.length === 0 && (
        <p
          className="text-sm text-[#5a5a72] py-4 text-center"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          No webhooks configured
        </p>
      )}

      <div className="border border-[#1e1e3a] p-4 space-y-3">
        <p
          className="text-xs text-[#5a5a72] tracking-widest uppercase"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Add Webhook
        </p>
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com/webhook"
          className="w-full bg-transparent border border-[#1e1e3a] text-sm px-3 py-2 outline-none placeholder:text-[#5a5a72]/60 focus:border-[#34d399]/50 transition-colors"
          style={{ fontFamily: "var(--font-mono)" }}
        />

        <div className="flex flex-wrap gap-2">
          {AVAILABLE_EVENTS.map((event) => (
            <button
              key={event}
              onClick={() => toggleEvent(event)}
              className={cn(
                "text-xs border px-2 py-1 transition-colors",
                selectedEvents.includes(event)
                  ? "border-[#34d399] text-[#34d399] bg-[#34d399]/10"
                  : "border-[#1e1e3a] text-[#5a5a72] hover:border-[#34d399]/50"
              )}
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {event}
            </button>
          ))}
        </div>

        <button
          onClick={createWebhook}
          disabled={submitting || !url.trim() || selectedEvents.length === 0}
          className="text-xs border border-[#1e1e3a] px-4 py-2 text-[#34d399] hover:bg-[#34d399]/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {submitting ? "CREATING..." : "CREATE WEBHOOK"}
        </button>
      </div>

      {newSecret && (
        <div className="border border-[#34d399]/50 bg-[#34d399]/5 p-4">
          <p
            className="text-xs text-[#34d399] tracking-widest uppercase mb-2"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Webhook Secret (shown once)
          </p>
          <p
            className="text-sm text-[#34d399] break-all select-all"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {newSecret}
          </p>
          <p className="text-xs text-[#5a5a72] mt-2">
            Save this secret now. It will not be shown again. Use it to verify
            webhook signatures via the X-Webhook-Signature header.
          </p>
        </div>
      )}
    </div>
  );
}
