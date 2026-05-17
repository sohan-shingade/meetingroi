// MeetingROI - Popup settings script

(function () {
  "use strict";

  const DEFAULTS = {
    hourlyRate: 75,
    attendeeCount: 3,
    apiUrl: "",
  };

  const hourlyRateInput = document.getElementById("hourlyRate");
  const attendeeCountInput = document.getElementById("attendeeCount");
  const apiUrlInput = document.getElementById("apiUrl");
  const saveBtn = document.getElementById("saveBtn");
  const statusEl = document.getElementById("status");

  // Load saved settings
  function loadSettings() {
    chrome.storage.sync.get(DEFAULTS, (result) => {
      hourlyRateInput.value = result.hourlyRate;
      attendeeCountInput.value = result.attendeeCount;
      apiUrlInput.value = result.apiUrl || "";
    });
  }

  // Save settings
  function saveSettings() {
    const hourlyRate = parseFloat(hourlyRateInput.value) || DEFAULTS.hourlyRate;
    const attendeeCount =
      parseInt(attendeeCountInput.value, 10) || DEFAULTS.attendeeCount;
    const apiUrl = (apiUrlInput.value || "").trim();

    // Validate
    if (hourlyRate <= 0) {
      showStatus("Hourly rate must be positive", true);
      return;
    }
    if (attendeeCount <= 0) {
      showStatus("Attendee count must be positive", true);
      return;
    }

    chrome.storage.sync.set({ hourlyRate, attendeeCount, apiUrl }, () => {
      if (chrome.runtime.lastError) {
        showStatus("Error saving: " + chrome.runtime.lastError.message, true);
      } else {
        showStatus("Settings saved");
      }
    });
  }

  // Show status message
  function showStatus(message, isError) {
    statusEl.textContent = message;
    statusEl.style.color = isError ? "#ef4444" : "#34d399";
    statusEl.style.opacity = "1";

    clearTimeout(showStatus._timeout);
    showStatus._timeout = setTimeout(() => {
      statusEl.style.opacity = "0";
      setTimeout(() => {
        statusEl.textContent = "";
        statusEl.style.opacity = "1";
      }, 300);
    }, 2000);
  }

  // Event listeners
  saveBtn.addEventListener("click", saveSettings);

  // Allow Enter key to save
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      saveSettings();
    }
  });

  // Initialize
  loadSettings();
})();
