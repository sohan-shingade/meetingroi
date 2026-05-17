"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Department {
  id: string;
  name: string;
  hourlyRate: string | null;
}

export function DepartmentsForm({
  teamId,
  departments: initialDepartments,
}: {
  teamId: string;
  departments: Department[];
}) {
  const [departments, setDepartments] = useState<Department[]>(initialDepartments);
  const [newName, setNewName] = useState("");
  const [newRate, setNewRate] = useState("");
  const [adding, setAdding] = useState(false);
  const [showAddRow, setShowAddRow] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleAdd = async () => {
    if (!newName.trim() || !newRate) return;
    setAdding(true);
    try {
      const res = await fetch("/api/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          hourlyRate: parseFloat(newRate),
        }),
      });
      if (res.ok) {
        const dept = await res.json();
        setDepartments((prev) => [...prev, dept]);
        setNewName("");
        setNewRate("");
        setShowAddRow(false);
      }
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/departments?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDepartments((prev) => prev.filter((d) => d.id !== id));
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleUpdate = async (id: string, name: string, hourlyRate: string) => {
    setSavingId(id);
    try {
      const res = await fetch("/api/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          hourlyRate: parseFloat(hourlyRate),
        }),
      });
      if (res.ok) {
        // Delete old and keep the new one
        await fetch(`/api/departments?id=${id}`, { method: "DELETE" });
        const dept = await res.json();
        setDepartments((prev) =>
          prev.map((d) => (d.id === id ? dept : d))
        );
      }
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {departments.length === 0 && !showAddRow && (
        <p className="text-sm text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
          No departments yet. Add one to set role-based rates.
        </p>
      )}

      {departments.map((dept) => (
        <DepartmentRow
          key={dept.id}
          department={dept}
          onDelete={() => handleDelete(dept.id)}
          deleting={deletingId === dept.id}
          saving={savingId === dept.id}
          onSave={(name, rate) => handleUpdate(dept.id, name, rate)}
        />
      ))}

      {showAddRow && (
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label
              className="text-xs text-[#5a5a72] mb-1.5 block"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Name
            </label>
            <Input
              type="text"
              placeholder="Engineering"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="bg-[#0a0a18] border-[#1e1e3a] text-[#e8e8f0] rounded-none focus:border-[#34d399] focus:ring-[#34d399]"
              style={{ fontFamily: "var(--font-mono)" }}
            />
          </div>
          <div className="w-32">
            <label
              className="text-xs text-[#5a5a72] mb-1.5 block"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              $/hour
            </label>
            <Input
              type="number"
              min="0"
              step="1"
              placeholder="100"
              value={newRate}
              onChange={(e) => setNewRate(e.target.value)}
              className="bg-[#0a0a18] border-[#1e1e3a] text-[#e8e8f0] rounded-none focus:border-[#34d399] focus:ring-[#34d399]"
              style={{ fontFamily: "var(--font-mono)" }}
            />
          </div>
          <Button
            onClick={handleAdd}
            disabled={adding || !newName.trim() || !newRate}
            className="bg-[#34d399] hover:bg-[#2bc48a] text-[#0a0a18] font-semibold rounded-none"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {adding ? "..." : "SAVE"}
          </Button>
          <Button
            onClick={() => {
              setShowAddRow(false);
              setNewName("");
              setNewRate("");
            }}
            variant="ghost"
            className="text-[#5a5a72] hover:text-[#e8e8f0] rounded-none"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            CANCEL
          </Button>
        </div>
      )}

      {!showAddRow && (
        <Button
          onClick={() => setShowAddRow(true)}
          variant="outline"
          className="border-[#1e1e3a] bg-transparent text-[#5a5a72] hover:text-[#34d399] hover:border-[#34d399] rounded-none"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          + ADD DEPARTMENT
        </Button>
      )}
    </div>
  );
}

function DepartmentRow({
  department,
  onDelete,
  onSave,
  deleting,
  saving,
}: {
  department: Department;
  onDelete: () => void;
  onSave: (name: string, rate: string) => void;
  deleting: boolean;
  saving: boolean;
}) {
  const [name, setName] = useState(department.name);
  const [rate, setRate] = useState(department.hourlyRate || "75");
  const isDirty = name !== department.name || rate !== (department.hourlyRate || "75");

  return (
    <div className="flex items-end gap-3">
      <div className="flex-1">
        <Input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="bg-[#0a0a18] border-[#1e1e3a] text-[#e8e8f0] rounded-none focus:border-[#34d399] focus:ring-[#34d399]"
          style={{ fontFamily: "var(--font-mono)" }}
        />
      </div>
      <div className="w-32">
        <Input
          type="number"
          min="0"
          step="1"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
          className="bg-[#0a0a18] border-[#1e1e3a] text-[#e8e8f0] rounded-none focus:border-[#34d399] focus:ring-[#34d399]"
          style={{ fontFamily: "var(--font-mono)" }}
        />
      </div>
      {isDirty && (
        <Button
          onClick={() => onSave(name, rate)}
          disabled={saving}
          className="bg-[#34d399] hover:bg-[#2bc48a] text-[#0a0a18] font-semibold rounded-none"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {saving ? "..." : "SAVE"}
        </Button>
      )}
      <Button
        onClick={onDelete}
        disabled={deleting}
        variant="ghost"
        className="text-[#5a5a72] hover:text-red-400 rounded-none"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {deleting ? "..." : "DELETE"}
      </Button>
    </div>
  );
}
