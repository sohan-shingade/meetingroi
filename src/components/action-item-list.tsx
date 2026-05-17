"use client";

import { useState, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ActionItem {
  id: string;
  text: string;
  assigneeEmail: string | null;
  completed: boolean | null;
  dueDate: string | null;
  createdAt: string;
}

interface ActionItemListProps {
  meetingId: string;
  initialItems: ActionItem[];
}

export function ActionItemList({ meetingId, initialItems }: ActionItemListProps) {
  const [items, setItems] = useState<ActionItem[]>(initialItems);
  const [newText, setNewText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addItem = async () => {
    const text = newText.trim();
    if (!text || submitting) return;
    setSubmitting(true);

    try {
      const res = await fetch("/api/action-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingId, text }),
      });
      if (!res.ok) throw new Error("Failed to create");
      const item = await res.json();
      setItems((prev) => [...prev, item]);
      setNewText("");
      inputRef.current?.focus();
    } catch {
      // silently fail
    } finally {
      setSubmitting(false);
    }
  };

  const toggleCompleted = async (id: string, completed: boolean) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, completed } : i))
    );

    try {
      const res = await fetch("/api/action-items", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, completed }),
      });
      if (!res.ok) throw new Error("Failed to update");
    } catch {
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, completed: !completed } : i))
      );
    }
  };

  const startEditing = (item: ActionItem) => {
    setEditingId(item.id);
    setEditText(item.text);
  };

  const saveEdit = async (id: string) => {
    const text = editText.trim();
    if (!text) return;
    setEditingId(null);

    const prev = items.find((i) => i.id === id)?.text;
    if (prev === text) return;

    setItems((items) =>
      items.map((i) => (i.id === id ? { ...i, text } : i))
    );

    try {
      const res = await fetch("/api/action-items", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, text }),
      });
      if (!res.ok) throw new Error("Failed to update");
    } catch {
      setItems((items) =>
        items.map((i) => (i.id === id ? { ...i, text: prev || text } : i))
      );
    }
  };

  const deleteItem = async (id: string) => {
    const previous = items;
    setItems((prev) => prev.filter((i) => i.id !== id));

    try {
      const res = await fetch(`/api/action-items?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
    } catch {
      setItems(previous);
    }
  };

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex items-center gap-3 group border border-[#1e1e3a] px-3 py-2 bg-[#0a0a18]"
        >
          <input
            type="checkbox"
            checked={item.completed || false}
            onChange={(e) => toggleCompleted(item.id, e.target.checked)}
            className="h-4 w-4 rounded border-[#1e1e3a] bg-transparent accent-[#34d399] cursor-pointer flex-shrink-0"
          />
          <div className="flex-1 min-w-0">
            {editingId === item.id ? (
              <input
                type="text"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onBlur={() => saveEdit(item.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveEdit(item.id);
                  if (e.key === "Escape") setEditingId(null);
                }}
                autoFocus
                className="w-full bg-transparent border-b border-[#34d399]/50 text-sm outline-none py-0.5"
                style={{ fontFamily: "var(--font-mono)" }}
              />
            ) : (
              <span
                onClick={() => startEditing(item)}
                className={cn(
                  "text-sm cursor-text block truncate",
                  item.completed
                    ? "line-through text-[#5a5a72]"
                    : "text-[#c0c0d0]"
                )}
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {item.text}
              </span>
            )}
            {item.assigneeEmail && (
              <span
                className="text-[10px] text-[#5a5a72] border border-[#1e1e3a] px-1.5 py-0.5 mt-1 inline-block"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {item.assigneeEmail}
              </span>
            )}
          </div>
          <button
            onClick={() => deleteItem(item.id)}
            className="opacity-0 group-hover:opacity-100 text-[#5a5a72] hover:text-red-400 transition-opacity flex-shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}

      <div className="flex items-center gap-2 mt-3">
        <input
          ref={inputRef}
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") addItem();
          }}
          placeholder="Add action item..."
          disabled={submitting}
          className="flex-1 bg-transparent border border-[#1e1e3a] text-sm px-3 py-2 outline-none placeholder:text-[#5a5a72]/60 focus:border-[#34d399]/50 transition-colors"
          style={{ fontFamily: "var(--font-mono)" }}
        />
        <button
          onClick={addItem}
          disabled={submitting || !newText.trim()}
          className="text-xs border border-[#1e1e3a] px-3 py-2 text-[#34d399] hover:bg-[#34d399]/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          ADD
        </button>
      </div>
    </div>
  );
}
