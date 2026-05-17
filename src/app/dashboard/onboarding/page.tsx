"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

interface CalendarItem {
  id: string;
  summary: string;
  primary: boolean;
  backgroundColor: string;
}

const STEPS = ["WELCOME", "RATE", "CALENDARS", "FILTERS", "START", "SYNC"];

const DEFAULT_KEYWORDS = "Lunch, Focus Time, OOO, Block, Personal";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);

  // Step 2: Hourly rate
  const [hourlyRate, setHourlyRate] = useState(75);

  // Step 3: Calendars
  const [calendars, setCalendars] = useState<CalendarItem[]>([]);
  const [selectedCalendarIds, setSelectedCalendarIds] = useState<string[]>([]);
  const [loadingCalendars, setLoadingCalendars] = useState(false);

  // Step 4: Filters
  const [minAttendees, setMinAttendees] = useState(2);
  const [skipAllDay, setSkipAllDay] = useState(true);
  const [skipKeywords, setSkipKeywords] = useState(DEFAULT_KEYWORDS);

  // Step 5: Start date
  const [startOption, setStartOption] = useState<string>("week");

  // Step 6: Sync
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<"idle" | "saving" | "syncing" | "done" | "error">("idle");

  const fetchCalendars = useCallback(async () => {
    setLoadingCalendars(true);
    try {
      const res = await fetch("/api/calendars");
      const data = await res.json();
      if (Array.isArray(data)) {
        setCalendars(data);
        const primaryIds = data.filter((c: CalendarItem) => c.primary).map((c: CalendarItem) => c.id);
        setSelectedCalendarIds(primaryIds);
      }
    } catch {
      // silently fail
    } finally {
      setLoadingCalendars(false);
    }
  }, []);

  useEffect(() => {
    if (step === 2) {
      fetchCalendars();
    }
  }, [step, fetchCalendars]);

  const toggleCalendar = (id: string) => {
    setSelectedCalendarIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const selectAll = () => setSelectedCalendarIds(calendars.map((c) => c.id));
  const deselectAll = () => setSelectedCalendarIds([]);

  const handleSync = async () => {
    setSyncing(true);
    setSyncStatus("saving");

    try {
      const keywords = skipKeywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean);

      const settingsRes = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resetData: true,
          hourlyRate,
          syncCalendarIds: selectedCalendarIds.length > 0 ? selectedCalendarIds : null,
          syncMinAttendees: minAttendees,
          syncSkipAllDay: skipAllDay,
          syncSkipKeywords: keywords.length > 0 ? keywords : null,
          syncStartDate: computeStartDate(),
          onboardingComplete: true,
        }),
      });

      if (!settingsRes.ok) {
        throw new Error("Failed to save settings");
      }

      setSyncStatus("syncing");

      const syncRes = await fetch("/api/sync", { method: "POST" });
      if (!syncRes.ok) {
        throw new Error("Failed to sync");
      }

      setSyncStatus("done");
      setTimeout(() => {
        router.push("/dashboard");
      }, 1500);
    } catch {
      setSyncStatus("error");
      setSyncing(false);
    }
  };

  const computeStartDate = () => {
    const now = new Date();
    switch (startOption) {
      case "today": return now.toISOString().split("T")[0];
      case "week": return new Date(now.getTime() - 7 * 86400000).toISOString().split("T")[0];
      case "2weeks": return new Date(now.getTime() - 14 * 86400000).toISOString().split("T")[0];
      case "month": return new Date(now.getTime() - 30 * 86400000).toISOString().split("T")[0];
      case "3months": return new Date(now.getTime() - 90 * 86400000).toISOString().split("T")[0];
      default: return new Date(now.getTime() - 7 * 86400000).toISOString().split("T")[0];
    }
  };

  const canGoNext = () => {
    if (step === 0) return true;
    if (step === 1) return hourlyRate > 0;
    if (step === 2) return true;
    if (step === 3) return true;
    if (step === 4) return true;
    if (step === 5) return !syncing;
    return true;
  };

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-start pt-8">
      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-12" style={{ fontFamily: "var(--font-mono)" }}>
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <span
              className={`text-xs tracking-wider ${
                i === step
                  ? "text-[#34d399]"
                  : i < step
                  ? "text-[#e8e8f0]"
                  : "text-[#5a5a72]"
              }`}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            {i < STEPS.length - 1 && (
              <span className="text-[#1e1e3a]">{"\u2014"}</span>
            )}
          </div>
        ))}
      </div>

      <div className="w-full max-w-xl">
        {/* Step 1: Welcome */}
        {step === 0 && (
          <div className="space-y-8">
            <h1
              className="text-xl font-bold tracking-widest text-[#e8e8f0] uppercase"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              LET&apos;S SET UP YOUR MEETING TRACKER
            </h1>

            <div
              className="text-[#1e1e3a] text-[10px] select-none"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {"═".repeat(60)}
            </div>

            <div className="space-y-6">
              {[
                {
                  num: "01",
                  title: "CONNECT",
                  desc: "We read your Google Calendar events (read-only). We never create, edit, or delete anything.",
                },
                {
                  num: "02",
                  title: "CALCULATE",
                  desc: "For each meeting, we compute: duration \u00d7 attendees \u00d7 your hourly rate = meeting cost.",
                },
                {
                  num: "03",
                  title: "INSIGHTS",
                  desc: "See which meetings burn the most money, rate them, get weekly reports. Cut the ones that don\u2019t earn their cost.",
                },
              ].map((item) => (
                <div key={item.num} className="flex gap-4">
                  <span
                    className="text-[#34d399] text-sm font-bold shrink-0"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {item.num}
                  </span>
                  <div>
                    <p
                      className="text-sm font-bold text-[#e8e8f0] tracking-wider uppercase mb-1"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {item.title}
                    </p>
                    <p className="text-sm text-[#6a6a8a]">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div
              className="text-[#1e1e3a] text-[10px] select-none"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {"═".repeat(60)}
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setStep(1)}
                className="px-6 py-2.5 bg-[#34d399] text-[#0a0a18] text-sm font-bold tracking-wider uppercase rounded-none"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                NEXT
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Hourly Rate */}
        {step === 1 && (
          <div className="space-y-8">
            <h1
              className="text-xl font-bold tracking-widest text-[#e8e8f0] uppercase"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              SET YOUR HOURLY RATE
            </h1>

            <div
              className="text-[#1e1e3a] text-[10px] select-none"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {"═".repeat(60)}
            </div>

            <div className="space-y-4">
              <label
                className="text-xs text-[#5a5a72] tracking-widest uppercase block"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                HOURLY RATE (USD)
              </label>
              <div className="relative">
                <span
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5a5a72]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  $
                </span>
                <input
                  type="number"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(Number(e.target.value))}
                  className="w-full bg-[#0f0f22] border border-[#1e1e3a] text-[#e8e8f0] px-8 py-2.5 text-sm rounded-none focus:outline-none focus:border-[#34d399]"
                  style={{ fontFamily: "var(--font-mono)" }}
                  min={1}
                  max={10000}
                />
              </div>
              <p className="text-xs text-[#5a5a72]">
                Your total annual salary &divide; 2080 hours. Used to calculate meeting costs.
              </p>

              <div className="flex gap-2 flex-wrap pt-2">
                {[50, 75, 100, 150, 200].map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setHourlyRate(preset)}
                    className={`px-4 py-1.5 text-xs tracking-wider rounded-none border transition-colors ${
                      hourlyRate === preset
                        ? "border-[#34d399] text-[#34d399] bg-[#34d399]/10"
                        : "border-[#1e1e3a] text-[#6a6a8a] hover:border-[#34d399]/50"
                    }`}
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    ${preset}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="text-[#1e1e3a] text-[10px] select-none"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {"═".repeat(60)}
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => setStep(0)}
                className="px-6 py-2.5 border border-[#1e1e3a] text-[#6a6a8a] text-sm font-bold tracking-wider uppercase rounded-none"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                BACK
              </button>
              <button
                onClick={() => setStep(2)}
                disabled={!canGoNext()}
                className="px-6 py-2.5 bg-[#34d399] text-[#0a0a18] text-sm font-bold tracking-wider uppercase rounded-none disabled:opacity-40"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                NEXT
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Choose Calendars */}
        {step === 2 && (
          <div className="space-y-8">
            <h1
              className="text-xl font-bold tracking-widest text-[#e8e8f0] uppercase"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              CHOOSE CALENDARS
            </h1>

            <div
              className="text-[#1e1e3a] text-[10px] select-none"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {"═".repeat(60)}
            </div>

            {loadingCalendars ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-12 bg-[#0f0f22] border border-[#1e1e3a] animate-pulse"
                  />
                ))}
              </div>
            ) : calendars.length === 0 ? (
              <div className="border border-[#1e1e3a] bg-[#0f0f22] p-8 text-center">
                <p
                  className="text-sm text-[#5a5a72]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  No calendars found. Your primary calendar will be used.
                </p>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <button
                    onClick={selectAll}
                    className="px-3 py-1.5 text-xs border border-[#1e1e3a] text-[#6a6a8a] tracking-wider uppercase rounded-none hover:border-[#34d399]/50 hover:text-[#e8e8f0] transition-colors"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    SELECT ALL
                  </button>
                  <button
                    onClick={deselectAll}
                    className="px-3 py-1.5 text-xs border border-[#1e1e3a] text-[#6a6a8a] tracking-wider uppercase rounded-none hover:border-[#34d399]/50 hover:text-[#e8e8f0] transition-colors"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    DESELECT ALL
                  </button>
                </div>

                <div className="space-y-px">
                  {calendars.map((cal) => (
                    <label
                      key={cal.id}
                      className={`flex items-center gap-3 px-4 py-3 border cursor-pointer transition-colors ${
                        selectedCalendarIds.includes(cal.id!)
                          ? "border-[#34d399]/30 bg-[#34d399]/5"
                          : "border-[#1e1e3a] bg-[#0f0f22] hover:border-[#1e1e3a]/80"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedCalendarIds.includes(cal.id!)}
                        onChange={() => toggleCalendar(cal.id!)}
                        className="accent-[#34d399] h-4 w-4"
                      />
                      <span
                        className="h-3 w-3 shrink-0"
                        style={{ backgroundColor: cal.backgroundColor || "#34d399" }}
                      />
                      <span
                        className="text-sm text-[#e8e8f0] flex-1"
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {cal.summary}
                      </span>
                      {cal.primary && (
                        <span
                          className="text-[10px] text-[#34d399] tracking-wider uppercase"
                          style={{ fontFamily: "var(--font-mono)" }}
                        >
                          PRIMARY
                        </span>
                      )}
                    </label>
                  ))}
                </div>
              </>
            )}

            <div
              className="text-[#1e1e3a] text-[10px] select-none"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {"═".repeat(60)}
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => setStep(1)}
                className="px-6 py-2.5 border border-[#1e1e3a] text-[#6a6a8a] text-sm font-bold tracking-wider uppercase rounded-none"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                BACK
              </button>
              <button
                onClick={() => setStep(3)}
                className="px-6 py-2.5 bg-[#34d399] text-[#0a0a18] text-sm font-bold tracking-wider uppercase rounded-none"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                NEXT
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Filter Meetings */}
        {step === 3 && (
          <div className="space-y-8">
            <h1
              className="text-xl font-bold tracking-widest text-[#e8e8f0] uppercase"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              FILTER MEETINGS
            </h1>

            <div
              className="text-[#1e1e3a] text-[10px] select-none"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {"═".repeat(60)}
            </div>

            {/* Min attendees */}
            <div className="space-y-3">
              <label
                className="text-xs text-[#5a5a72] tracking-widest uppercase block"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                MINIMUM ATTENDEES
              </label>
              <select
                value={minAttendees}
                onChange={(e) => setMinAttendees(Number(e.target.value))}
                className="w-full bg-[#0f0f22] border border-[#1e1e3a] text-[#e8e8f0] px-4 py-2.5 text-sm rounded-none focus:outline-none focus:border-[#34d399] appearance-none cursor-pointer"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                <option value={1}>1 — All events</option>
                <option value={2}>2 — Meetings only</option>
                <option value={3}>3+</option>
              </select>
              <p className="text-xs text-[#5a5a72]">
                Set to 2 to skip personal events and focus blocks
              </p>
            </div>

            <div
              className="text-[#1e1e3a] text-[10px] select-none"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {"─".repeat(60)}
            </div>

            {/* Skip all-day */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label
                  className="text-xs text-[#5a5a72] tracking-widest uppercase"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  SKIP ALL-DAY EVENTS
                </label>
                <button
                  onClick={() => setSkipAllDay(!skipAllDay)}
                  className={`relative inline-flex h-6 w-11 items-center transition-colors ${
                    skipAllDay ? "bg-[#34d399]" : "bg-[#1e1e3a]"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform transition-transform ${
                      skipAllDay ? "translate-x-6 bg-[#0a0a18]" : "translate-x-1 bg-[#5a5a72]"
                    }`}
                  />
                </button>
              </div>
              <p className="text-xs text-[#5a5a72]">
                All-day events like holidays and OOO are usually not meetings
              </p>
            </div>

            <div
              className="text-[#1e1e3a] text-[10px] select-none"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {"─".repeat(60)}
            </div>

            {/* Skip keywords */}
            <div className="space-y-3">
              <label
                className="text-xs text-[#5a5a72] tracking-widest uppercase block"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                SKIP EVENTS WITH THESE WORDS
              </label>
              <input
                type="text"
                value={skipKeywords}
                onChange={(e) => setSkipKeywords(e.target.value)}
                className="w-full bg-[#0f0f22] border border-[#1e1e3a] text-[#e8e8f0] px-4 py-2.5 text-sm rounded-none focus:outline-none focus:border-[#34d399]"
                style={{ fontFamily: "var(--font-mono)" }}
                placeholder="Lunch, Focus Time, OOO, Block, Personal"
              />
              <p className="text-xs text-[#5a5a72]">
                Events with these words in the title will be ignored (comma-separated)
              </p>
            </div>

            <div
              className="text-[#1e1e3a] text-[10px] select-none"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {"═".repeat(60)}
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => setStep(2)}
                className="px-6 py-2.5 border border-[#1e1e3a] text-[#6a6a8a] text-sm font-bold tracking-wider uppercase rounded-none"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                BACK
              </button>
              <button
                onClick={() => setStep(4)}
                className="px-6 py-2.5 bg-[#34d399] text-[#0a0a18] text-sm font-bold tracking-wider uppercase rounded-none"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                NEXT
              </button>
            </div>
          </div>
        )}

        {/* Step 5: Start Date */}
        {step === 4 && (
          <div className="space-y-8">
            <h1
              className="text-xl font-bold tracking-widest text-[#e8e8f0] uppercase"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              WHEN SHOULD WE START?
            </h1>

            <div
              className="text-[#1e1e3a] text-[10px] select-none"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {"═".repeat(60)}
            </div>

            <p className="text-sm text-[#6a6a8a]">
              Choose how far back to pull your meeting history. We&apos;ll calculate
              costs for all meetings from this date forward.
            </p>

            <div className="space-y-px">
              {[
                { value: "today", label: "TODAY", desc: "Start fresh — only track from now" },
                { value: "week", label: "PAST WEEK", desc: "7 days of history — see this week\u2019s cost" },
                { value: "2weeks", label: "PAST 2 WEEKS", desc: "14 days — good starting snapshot" },
                { value: "month", label: "PAST MONTH", desc: "30 days — full monthly cost picture" },
                { value: "3months", label: "PAST 3 MONTHS", desc: "90 days — quarterly view (may take longer to sync)" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setStartOption(opt.value)}
                  className={`w-full text-left px-5 py-4 border transition-colors ${
                    startOption === opt.value
                      ? "border-[#34d399]/30 bg-[#34d399]/5"
                      : "border-[#1e1e3a] bg-[#0f0f22] hover:border-[#1e1e3a]/80"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p
                        className={`text-sm font-bold tracking-wider ${
                          startOption === opt.value ? "text-[#34d399]" : "text-[#e8e8f0]"
                        }`}
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {opt.label}
                      </p>
                      <p className="text-xs text-[#5a5a72] mt-0.5">{opt.desc}</p>
                    </div>
                    <div
                      className={`h-4 w-4 border-2 flex items-center justify-center ${
                        startOption === opt.value
                          ? "border-[#34d399]"
                          : "border-[#2a2a45]"
                      }`}
                    >
                      {startOption === opt.value && (
                        <div className="h-2 w-2 bg-[#34d399]" />
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div
              className="text-[#1e1e3a] text-[10px] select-none"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {"═".repeat(60)}
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => setStep(3)}
                className="px-6 py-2.5 border border-[#1e1e3a] text-[#6a6a8a] text-sm font-bold tracking-wider uppercase rounded-none"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                BACK
              </button>
              <button
                onClick={() => setStep(5)}
                className="px-6 py-2.5 bg-[#34d399] text-[#0a0a18] text-sm font-bold tracking-wider uppercase rounded-none"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                NEXT
              </button>
            </div>
          </div>
        )}

        {/* Step 6: Sync & Done */}
        {step === 5 && (
          <div className="space-y-8">
            <h1
              className="text-xl font-bold tracking-widest text-[#e8e8f0] uppercase"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              READY TO SYNC
            </h1>

            <div
              className="text-[#1e1e3a] text-[10px] select-none"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {"═".repeat(60)}
            </div>

            {/* Summary */}
            <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6 space-y-4">
              <p
                className="text-xs text-[#5a5a72] tracking-widest uppercase mb-4"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                CONFIGURATION SUMMARY
              </p>

              <div className="flex justify-between text-sm">
                <span className="text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
                  Hourly Rate
                </span>
                <span className="text-[#e8e8f0]" style={{ fontFamily: "var(--font-mono)" }}>
                  ${hourlyRate}/hr
                </span>
              </div>

              <div
                className="text-[#1e1e3a] text-[10px] select-none"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {"─".repeat(50)}
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
                  Calendars
                </span>
                <span className="text-[#e8e8f0]" style={{ fontFamily: "var(--font-mono)" }}>
                  {selectedCalendarIds.length > 0
                    ? `${selectedCalendarIds.length} selected`
                    : "Primary"}
                </span>
              </div>

              <div
                className="text-[#1e1e3a] text-[10px] select-none"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {"─".repeat(50)}
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
                  Min Attendees
                </span>
                <span className="text-[#e8e8f0]" style={{ fontFamily: "var(--font-mono)" }}>
                  {minAttendees}
                </span>
              </div>

              <div
                className="text-[#1e1e3a] text-[10px] select-none"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {"─".repeat(50)}
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
                  Skip All-Day
                </span>
                <span className="text-[#e8e8f0]" style={{ fontFamily: "var(--font-mono)" }}>
                  {skipAllDay ? "YES" : "NO"}
                </span>
              </div>

              <div
                className="text-[#1e1e3a] text-[10px] select-none"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {"─".repeat(50)}
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
                  Skip Keywords
                </span>
                <span className="text-[#e8e8f0] text-right max-w-[200px] truncate" style={{ fontFamily: "var(--font-mono)" }}>
                  {skipKeywords || "None"}
                </span>
              </div>

              <div
                className="text-[#1e1e3a] text-[10px] select-none"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {"─".repeat(50)}
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-[#5a5a72]" style={{ fontFamily: "var(--font-mono)" }}>
                  Start From
                </span>
                <span className="text-[#34d399]" style={{ fontFamily: "var(--font-mono)" }}>
                  {startOption === "today" ? "Today" : startOption === "week" ? "Past week" : startOption === "2weeks" ? "Past 2 weeks" : startOption === "month" ? "Past month" : "Past 3 months"}
                </span>
              </div>
            </div>

            <div
              className="text-[#1e1e3a] text-[10px] select-none"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {"═".repeat(60)}
            </div>

            {syncStatus === "error" && (
              <div className="border border-red-500/30 bg-red-500/5 p-4">
                <p
                  className="text-sm text-red-400"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  Something went wrong. Please try again.
                </p>
              </div>
            )}

            {syncStatus === "done" && (
              <div className="border border-[#34d399]/30 bg-[#34d399]/5 p-4">
                <p
                  className="text-sm text-[#34d399]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  Sync complete! Redirecting to dashboard...
                </p>
              </div>
            )}

            <div className="flex justify-between">
              <button
                onClick={() => setStep(4)}
                disabled={syncing}
                className="px-6 py-2.5 border border-[#1e1e3a] text-[#6a6a8a] text-sm font-bold tracking-wider uppercase rounded-none disabled:opacity-40"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                BACK
              </button>
              <button
                onClick={handleSync}
                disabled={syncing}
                className="px-8 py-3 bg-[#34d399] text-[#0a0a18] text-sm font-bold tracking-wider uppercase rounded-none disabled:opacity-40 transition-opacity"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {syncStatus === "idle" || syncStatus === "error"
                  ? "SYNC CALENDAR"
                  : syncStatus === "saving"
                  ? "SAVING SETTINGS..."
                  : syncStatus === "syncing"
                  ? "SYNCING EVENTS..."
                  : "DONE!"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
