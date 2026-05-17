// MeetingROI - Google Calendar cost overlay
// Injected on: calendar.google.com

(function () {
  "use strict";

  const DEFAULT_HOURLY_RATE = 75;
  const DEFAULT_ATTENDEE_COUNT = 3;
  const BADGE_ATTR = "data-mroi-cost";

  let hourlyRate = DEFAULT_HOURLY_RATE;
  let attendeeCount = DEFAULT_ATTENDEE_COUNT;

  // Load settings from chrome.storage.sync
  function loadSettings() {
    return new Promise((resolve) => {
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.sync) {
        chrome.storage.sync.get(
          { hourlyRate: DEFAULT_HOURLY_RATE, attendeeCount: DEFAULT_ATTENDEE_COUNT },
          (result) => {
            hourlyRate = parseFloat(result.hourlyRate) || DEFAULT_HOURLY_RATE;
            attendeeCount = parseInt(result.attendeeCount, 10) || DEFAULT_ATTENDEE_COUNT;
            resolve();
          }
        );
      } else {
        resolve();
      }
    });
  }

  // Parse a time string like "10:00am" or "2:30 PM" into minutes since midnight
  function parseTimeToMinutes(timeStr) {
    if (!timeStr) return null;

    const cleaned = timeStr.trim().toLowerCase().replace(/\s+/g, "");
    // Match patterns: "10:00am", "2:30pm", "10:00", "14:30"
    const match = cleaned.match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/);
    if (!match) return null;

    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const period = match[3];

    if (period === "pm" && hours !== 12) hours += 12;
    if (period === "am" && hours === 12) hours = 0;

    return hours * 60 + minutes;
  }

  // Parse duration in minutes from a time range string
  // Handles: "10:00 – 10:30", "10:00am – 11:00am", "2:00 – 3:30 PM"
  function parseDurationMinutes(timeRangeText) {
    if (!timeRangeText) return null;

    // Normalize different dash types
    const normalized = timeRangeText
      .replace(/\u2013|\u2014/g, "-") // en-dash, em-dash to hyphen
      .replace(/\s*-\s*/g, " - ");

    // Split on the separator
    const parts = normalized.split(/\s*-\s*/);
    if (parts.length !== 2) return null;

    let startStr = parts[0].trim();
    let endStr = parts[1].trim();

    // If start has no am/pm but end does, infer for start
    const endPeriodMatch = endStr.toLowerCase().match(/(am|pm)/);
    const startPeriodMatch = startStr.toLowerCase().match(/(am|pm)/);
    if (endPeriodMatch && !startPeriodMatch) {
      startStr = startStr + endPeriodMatch[1];
    }

    const startMinutes = parseTimeToMinutes(startStr);
    const endMinutes = parseTimeToMinutes(endStr);

    if (startMinutes === null || endMinutes === null) return null;

    let duration = endMinutes - startMinutes;
    // Handle overnight meetings
    if (duration <= 0) duration += 24 * 60;

    return duration;
  }

  // Calculate cost for a meeting
  function calculateCost(durationMinutes) {
    return (durationMinutes / 60) * attendeeCount * hourlyRate;
  }

  // Format dollar amount
  function formatCost(amount) {
    if (amount >= 1000) {
      return "$" + amount.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }
    return "$" + Math.round(amount);
  }

  // Create a cost badge element
  function createBadge(costText) {
    const badge = document.createElement("span");
    badge.className = "mroi-calendar-cost";
    badge.setAttribute(BADGE_ATTR, "true");
    badge.textContent = costText;
    return badge;
  }

  // Try to extract the time range text from an event element
  function extractTimeText(eventEl) {
    // Google Calendar uses aria-label on event containers with time info
    const ariaLabel = eventEl.getAttribute("aria-label") || "";

    // aria-label often contains time like "Meeting, 10:00 – 10:30"
    // Look for time range pattern in aria-label
    const timeRangeMatch = ariaLabel.match(
      /(\d{1,2}:\d{2}\s*(?:am|pm)?)\s*[\u2013\u2014-]\s*(\d{1,2}:\d{2}\s*(?:am|pm)?)/i
    );
    if (timeRangeMatch) {
      return timeRangeMatch[0];
    }

    // Look for time elements inside the event
    const timeEls = eventEl.querySelectorAll("[data-datekey], [aria-hidden]");
    for (const el of timeEls) {
      const text = el.textContent || "";
      const match = text.match(
        /(\d{1,2}:\d{2}\s*(?:am|pm)?)\s*[\u2013\u2014-]\s*(\d{1,2}:\d{2}\s*(?:am|pm)?)/i
      );
      if (match) return match[0];
    }

    // Check all text content within the event element
    const fullText = eventEl.textContent || "";
    const fullMatch = fullText.match(
      /(\d{1,2}:\d{2}\s*(?:am|pm)?)\s*[\u2013\u2014-]\s*(\d{1,2}:\d{2}\s*(?:am|pm)?)/i
    );
    if (fullMatch) return fullMatch[0];

    return null;
  }

  // Find the best element to append the badge after (the event title)
  function findTitleElement(eventEl) {
    // Google Calendar event chips typically have a span with the event title
    // Look for common patterns
    const spans = eventEl.querySelectorAll("span");
    for (const span of spans) {
      const text = (span.textContent || "").trim();
      // Skip very short text (likely time) or empty
      if (text.length > 2 && !text.match(/^\d{1,2}:\d{2}/)) {
        return span;
      }
    }
    // Fallback: return the first meaningful child
    return spans[0] || eventEl;
  }

  // Process all visible calendar events
  function processEvents() {
    // Google Calendar uses [data-eventid] for event containers
    const eventElements = document.querySelectorAll("[data-eventid]");

    eventElements.forEach((eventEl) => {
      // Skip if already processed
      if (eventEl.querySelector("[" + BADGE_ATTR + "]")) return;

      const timeText = extractTimeText(eventEl);
      if (!timeText) return;

      const durationMinutes = parseDurationMinutes(timeText);
      if (!durationMinutes || durationMinutes <= 0) return;

      const cost = calculateCost(durationMinutes);
      const badge = createBadge(formatCost(cost));

      const titleEl = findTitleElement(eventEl);
      if (titleEl && titleEl.parentNode) {
        titleEl.parentNode.insertBefore(badge, titleEl.nextSibling);
      }
    });

    // Also handle event chips in the month/week view that might not have data-eventid
    const eventChips = document.querySelectorAll(
      '[data-eventchip], [class*="event"], [class*="chip"]'
    );
    eventChips.forEach((chip) => {
      if (chip.querySelector("[" + BADGE_ATTR + "]")) return;
      if (chip.closest("[data-eventid]")) return; // Already handled above

      const timeText = extractTimeText(chip);
      if (!timeText) return;

      const durationMinutes = parseDurationMinutes(timeText);
      if (!durationMinutes || durationMinutes <= 0) return;

      const cost = calculateCost(durationMinutes);
      const badge = createBadge(formatCost(cost));

      const titleEl = findTitleElement(chip);
      if (titleEl && titleEl.parentNode) {
        titleEl.parentNode.insertBefore(badge, titleEl.nextSibling);
      }
    });
  }

  // Remove all existing badges (for recalculation)
  function clearBadges() {
    document.querySelectorAll("[" + BADGE_ATTR + "]").forEach((el) => el.remove());
  }

  // Recalculate all badges with current settings
  function recalculate() {
    clearBadges();
    processEvents();
  }

  // Set up MutationObserver to watch for DOM changes (calendar navigation, etc.)
  function observeDOM() {
    const observer = new MutationObserver((mutations) => {
      let shouldProcess = false;
      for (const mutation of mutations) {
        if (mutation.addedNodes.length > 0) {
          shouldProcess = true;
          break;
        }
      }
      if (shouldProcess) {
        // Debounce processing
        clearTimeout(observeDOM._timeout);
        observeDOM._timeout = setTimeout(processEvents, 300);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return observer;
  }

  // Listen for storage changes to update costs live
  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "sync") return;
      if (changes.hourlyRate) {
        hourlyRate =
          parseFloat(changes.hourlyRate.newValue) || DEFAULT_HOURLY_RATE;
      }
      if (changes.attendeeCount) {
        attendeeCount =
          parseInt(changes.attendeeCount.newValue, 10) || DEFAULT_ATTENDEE_COUNT;
      }
      recalculate();
    });
  }

  // Initialize
  loadSettings().then(() => {
    processEvents();
    observeDOM();
  });
})();
