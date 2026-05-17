// MeetingROI - Real-time meeting cost ticker for video call pages
// Injected on: meet.google.com, *.zoom.us, teams.microsoft.com

(function () {
  "use strict";

  // Prevent double-injection
  if (document.querySelector(".mroi-ticker")) return;

  const DEFAULT_HOURLY_RATE = 75;
  const DEFAULT_ATTENDEE_COUNT = 3;

  let hourlyRate = DEFAULT_HOURLY_RATE;
  let attendeeCount = DEFAULT_ATTENDEE_COUNT;
  let startTime = Date.now();
  let tickerInterval = null;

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

  // Format seconds into MM:SS
  function formatElapsed(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return (
      String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0")
    );
  }

  // Format dollar amount
  function formatCost(amount) {
    return "$" + amount.toFixed(2);
  }

  // Calculate current cost
  function calculateCost(elapsedMs) {
    const elapsedSeconds = elapsedMs / 1000;
    const elapsedHours = elapsedSeconds / 3600;
    return elapsedHours * attendeeCount * hourlyRate;
  }

  // Build the ticker DOM
  function createTicker() {
    const ticker = document.createElement("div");
    ticker.className = "mroi-ticker";

    // Header row: label + close button
    const header = document.createElement("div");
    header.className = "mroi-ticker-header";

    const label = document.createElement("span");
    label.className = "mroi-ticker-label";
    label.textContent = "MEETING COST";

    const closeBtn = document.createElement("button");
    closeBtn.className = "mroi-ticker-close";
    closeBtn.textContent = "\u00d7";
    closeBtn.title = "Dismiss";
    closeBtn.addEventListener("click", () => {
      destroyTicker();
    });

    header.appendChild(label);
    header.appendChild(closeBtn);

    // Amount
    const amount = document.createElement("div");
    amount.className = "mroi-ticker-amount";
    amount.id = "mroi-amount";
    amount.textContent = "$0.00";

    // Elapsed time
    const elapsed = document.createElement("div");
    elapsed.className = "mroi-ticker-elapsed";
    elapsed.id = "mroi-elapsed";
    elapsed.textContent = "00:00";

    ticker.appendChild(header);
    ticker.appendChild(amount);
    ticker.appendChild(elapsed);

    document.body.appendChild(ticker);
    return ticker;
  }

  // Update the ticker display
  function updateTicker() {
    const amountEl = document.getElementById("mroi-amount");
    const elapsedEl = document.getElementById("mroi-elapsed");
    if (!amountEl || !elapsedEl) return;

    const elapsedMs = Date.now() - startTime;
    const cost = calculateCost(elapsedMs);
    const elapsedSeconds = Math.floor(elapsedMs / 1000);

    amountEl.textContent = formatCost(cost);
    elapsedEl.textContent = formatElapsed(elapsedSeconds);
  }

  // Start the ticker
  function startTicker() {
    startTime = Date.now();
    createTicker();
    updateTicker();
    tickerInterval = setInterval(updateTicker, 1000);
  }

  // Destroy the ticker
  function destroyTicker() {
    if (tickerInterval) {
      clearInterval(tickerInterval);
      tickerInterval = null;
    }
    const ticker = document.querySelector(".mroi-ticker");
    if (ticker) {
      ticker.remove();
    }
  }

  // Listen for storage changes to update settings live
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
    });
  }

  // Initialize
  loadSettings().then(() => {
    startTicker();
  });
})();
