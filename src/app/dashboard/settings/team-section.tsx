"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface TeamProps {
  team: { id: string; name: string; ownerId: string } | null;
  members: { id: string; name: string | null; email: string; hourlyRate: string | null }[];
  currentUserId: string;
}

export function TeamSection({ team, members, currentUserId }: TeamProps) {
  const router = useRouter();

  if (!team) {
    return <CreateTeamForm />;
  }

  const isOwner = team.ownerId === currentUserId;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3
          className="text-sm font-semibold text-[#e8e8f0]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {team.name}
        </h3>
        <span
          className="text-xs border border-[#1e1e3a] px-2 py-1 text-[#34d399]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {members.length} {members.length === 1 ? "MEMBER" : "MEMBERS"}
        </span>
      </div>

      {isOwner && <InviteForm onInvited={() => router.refresh()} />}

      <div className="text-[#1e1e3a] text-[10px] select-none" style={{ fontFamily: "var(--font-mono)" }}>
        {"─".repeat(80)}
      </div>

      <div className="space-y-3">
        {members.map((member) => (
          <div key={member.id} className="flex items-center justify-between text-sm">
            <div className="flex-1 min-w-0">
              <span className="text-[#e8e8f0]">{member.name || "—"}</span>
              <span className="text-[#5a5a72] ml-3" style={{ fontFamily: "var(--font-mono)" }}>
                {member.email}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span
                className="text-xs text-[#6a6a8a]"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                ${member.hourlyRate || "75"}/hr
              </span>
              {isOwner && member.id !== currentUserId && (
                <RemoveButton
                  userId={member.id}
                  onRemoved={() => router.refresh()}
                />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CreateTeamForm() {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create team");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-[#6a6a8a]">
        Create a team to share meeting cost data and set department rates.
      </p>
      <form onSubmit={handleCreate} className="flex gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Team name"
          className="flex-1 bg-[#0a0a18] border border-[#1e1e3a] px-3 py-2 text-sm text-[#e8e8f0] placeholder:text-[#5a5a72] outline-none focus:border-[#34d399]"
          style={{ fontFamily: "var(--font-mono)" }}
        />
        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="border border-[#1e1e3a] text-[#6a6a8a] hover:border-[#34d399] hover:text-[#34d399] px-4 py-2 text-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {loading ? "CREATING..." : "CREATE TEAM"}
        </button>
      </form>
      {error && (
        <p className="text-xs text-red-400" style={{ fontFamily: "var(--font-mono)" }}>
          {error}
        </p>
      )}
    </div>
  );
}

function InviteForm({ onInvited }: { onInvited: () => void }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const res = await fetch("/api/teams/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to invite");
        return;
      }
      if (data.joined) {
        setMessage("User added to team");
        setEmail("");
        onInvited();
      } else {
        setMessage(`Share invite link: ${data.inviteLink}`);
        setEmail("");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <form onSubmit={handleInvite} className="flex gap-3">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="member@company.com"
          className="flex-1 bg-[#0a0a18] border border-[#1e1e3a] px-3 py-2 text-sm text-[#e8e8f0] placeholder:text-[#5a5a72] outline-none focus:border-[#34d399]"
          style={{ fontFamily: "var(--font-mono)" }}
        />
        <button
          type="submit"
          disabled={loading || !email.trim()}
          className="border border-[#1e1e3a] text-[#6a6a8a] hover:border-[#34d399] hover:text-[#34d399] px-4 py-2 text-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {loading ? "INVITING..." : "INVITE"}
        </button>
      </form>
      {message && (
        <p className="text-xs text-[#34d399]" style={{ fontFamily: "var(--font-mono)" }}>
          {message}
        </p>
      )}
      {error && (
        <p className="text-xs text-red-400" style={{ fontFamily: "var(--font-mono)" }}>
          {error}
        </p>
      )}
    </div>
  );
}

function RemoveButton({ userId, onRemoved }: { userId: string; onRemoved: () => void }) {
  const [loading, setLoading] = useState(false);

  async function handleRemove() {
    if (!confirm("Remove this member from the team?")) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/teams/invite?userId=${userId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        onRemoved();
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleRemove}
      disabled={loading}
      className="text-xs text-[#5a5a72] hover:text-red-400 transition-colors disabled:opacity-40"
      style={{ fontFamily: "var(--font-mono)" }}
    >
      {loading ? "..." : "REMOVE"}
    </button>
  );
}
