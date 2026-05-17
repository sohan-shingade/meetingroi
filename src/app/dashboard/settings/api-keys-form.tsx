"use client";

import { useState } from "react";
import { X, Copy, Check } from "lucide-react";

interface ApiKey {
  id: string;
  name: string;
  maskedKey: string;
  lastUsedAt: string | null;
  createdAt: string;
}

interface ApiKeysFormProps {
  apiKeys: ApiKey[];
}

export function ApiKeysForm({ apiKeys: initialKeys }: ApiKeysFormProps) {
  const [keys, setKeys] = useState<ApiKey[]>(initialKeys);
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const createKey = async () => {
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    setNewKey(null);

    try {
      const res = await fetch("/api/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      if (!res.ok) throw new Error("Failed to create");
      const data = await res.json();
      setNewKey(data.key);
      setKeys((prev) => [
        ...prev,
        {
          id: data.id,
          name: data.name,
          maskedKey: data.key.slice(0, 8) + "...",
          lastUsedAt: null,
          createdAt: data.createdAt,
        },
      ]);
      setName("");
    } catch {
      // silently fail
    } finally {
      setSubmitting(false);
    }
  };

  const deleteKey = async (id: string) => {
    const previous = keys;
    setKeys((prev) => prev.filter((k) => k.id !== id));

    try {
      const res = await fetch(`/api/keys?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
    } catch {
      setKeys(previous);
    }
  };

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      {keys.map((k) => (
        <div
          key={k.id}
          className="flex items-center gap-3 group border border-[#1e1e3a] px-3 py-3 bg-[#0a0a18]"
        >
          <div className="flex-1 min-w-0">
            <p
              className="text-sm text-[#c0c0d0]"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {k.name}
            </p>
            <div className="flex gap-3 mt-1.5">
              <span
                className="text-xs text-[#5a5a72]"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {k.maskedKey}
              </span>
              <span
                className="text-xs text-[#5a5a72]"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {k.lastUsedAt
                  ? `Last used ${new Date(k.lastUsedAt).toLocaleDateString()}`
                  : "Never used"}
              </span>
            </div>
          </div>
          <button
            onClick={() => deleteKey(k.id)}
            className="opacity-0 group-hover:opacity-100 text-[#5a5a72] hover:text-red-400 transition-opacity flex-shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}

      {keys.length === 0 && (
        <p
          className="text-sm text-[#5a5a72] py-4 text-center"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          No API keys created
        </p>
      )}

      <div className="border border-[#1e1e3a] p-4 space-y-3">
        <p
          className="text-xs text-[#5a5a72] tracking-widest uppercase"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Generate New Key
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Key name (e.g. CI/CD, Dashboard)"
            className="flex-1 bg-transparent border border-[#1e1e3a] text-sm px-3 py-2 outline-none placeholder:text-[#5a5a72]/60 focus:border-[#34d399]/50 transition-colors"
            style={{ fontFamily: "var(--font-mono)" }}
            onKeyDown={(e) => {
              if (e.key === "Enter") createKey();
            }}
          />
          <button
            onClick={createKey}
            disabled={submitting || !name.trim()}
            className="text-xs border border-[#1e1e3a] px-4 py-2 text-[#34d399] hover:bg-[#34d399]/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {submitting ? "GENERATING..." : "GENERATE KEY"}
          </button>
        </div>
      </div>

      {newKey && (
        <div className="border border-[#34d399]/50 bg-[#34d399]/5 p-4">
          <p
            className="text-xs text-[#34d399] tracking-widest uppercase mb-2"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            API Key (shown once)
          </p>
          <div className="flex items-center gap-2">
            <p
              className="text-sm text-[#34d399] break-all select-all flex-1"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {newKey}
            </p>
            <button
              onClick={() => copyToClipboard(newKey)}
              className="flex-shrink-0 text-[#34d399] hover:text-[#34d399]/80 transition-colors border border-[#34d399]/30 px-2 py-1"
            >
              {copied ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          </div>
          <p className="text-xs text-[#5a5a72] mt-2">
            This key won&apos;t be shown again. Store it somewhere safe.
          </p>
        </div>
      )}
    </div>
  );
}
