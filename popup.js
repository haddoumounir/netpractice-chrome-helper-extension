/**
 * NetPractice Helper - Popup Script
 * Manages UI and user interactions
 */

// Configuration constants
const CONFIG = {
  STORAGE_KEY: "autoRemove",
  STATUS_TIMEOUT: 2500,
  FIELD_NAME_LIMIT: 50
};

const DOM_SELECTORS = {
  clearBtn: "clearBtn",
  listBtn: "listBtn",
  autoRemove: "autoRemove",
  statusMsg: "statusMsg",
  fieldCount: "fieldCount",
  modal: "modal",
  fieldsList: "fieldsList",
  closeModal: "closeModalBtn"
};

/**
 * Initialize popup on DOM ready
 */
document.addEventListener("DOMContentLoaded", function() {
  const elements = cacheDOM();
  
  if (!validateElements(elements)) {
    console.error("NetPractice Helper: Failed to initialize - Missing DOM elements");
    return;
  }

  setupEventListeners(elements);
  loadUserPreferences(elements);
  initializeCurrentTab(elements);
});

/**
 * Cache all DOM elements
 * @returns {Object} Cached DOM elements
 */
function cacheDOM() {
  const elements = {};
  for (const key in DOM_SELECTORS) {
    elements[key] = document.getElementById(DOM_SELECTORS[key]);
  }
  return elements;
}

/**
 * Validate that all required DOM elements exist
 * @param {Object} el - Cached elements
 * @returns {boolean} True if all elements exist
 */
function validateElements(el) {
  return Object.values(el).every(function(element) {
    return element !== null;
  });
}

/**
 * Setup all event listeners
 * @param {Object} el - Cached DOM elements
 */
function setupEventListeners(el) {
  el.closeModal.addEventListener("click", function() {
    closeModal(el);
  });

  el.modal.addEventListener("click", function(e) {
    if (e.target === el.modal) {
      closeModal(el);
    }
  });

  el.clearBtn.addEventListener("click", function() {
    handleClearFields(el);
  });

  el.listBtn.addEventListener("click", function() {
    handleListFields(el);
  });

  el.autoRemove.addEventListener("change", function() {
    handleAutoRemoveToggle(el);
  });
}

/**
 * Close modal dialog
 * @param {Object} el - Cached DOM elements
 */
function closeModal(el) {
  el.modal.style.display = "none";
}

/**
 * Load user preferences from storage
 * @param {Object} el - Cached DOM elements
 */
function loadUserPreferences(el) {
  chrome.storage.sync.get([CONFIG.STORAGE_KEY], function(result) {
    if (result && typeof result[CONFIG.STORAGE_KEY] === "boolean") {
      el.autoRemove.checked = result[CONFIG.STORAGE_KEY];
    }
  });
}

/**
 * Initialize current tab and check if it's a NetPractice page
 * @param {Object} el - Cached DOM elements
 */
function initializeCurrentTab(el) {
  chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
    if (!tabs || tabs.length === 0) {
      showStatus(el, "Unable to access current tab", "error");
      disableControls(el);
      return;
    }

    const tab = tabs[0];
    if (!isNetPracticePage(tab.url)) {
      showStatus(el, "Not on a NetPractice level page", "error");
      disableControls(el);
      return;
    }

    updateFieldCount(el, tab.id);
  });
}

/**
 * Check if current URL is a NetPractice page
 * @param {string} url - URL to check
 * @returns {boolean} True if NetPractice page
 */
function isNetPracticePage(url) {
  return url && (url.includes("level") || url.includes("index.html"));
}

/**
 * Handle clear fields button click
 * @param {Object} el - Cached DOM elements
 */
function handleClearFields(el) {
  chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
    if (!tabs || tabs.length === 0) {
      showStatus(el, "Unable to access current tab", "error");
      return;
    }

    const tabId = tabs[0].id;
    chrome.scripting.executeScript(
      {
        target: { tabId: tabId },
        function: clearAllFields
      },
      function(results) {
        handleScriptResults(el, results, "Cleared");
        updateFieldCount(el, tabId);
      }
    );
  });
}

/**
 * Handle list fields button click
 * @param {Object} el - Cached DOM elements
 */
function handleListFields(el) {
  chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
    if (!tabs || tabs.length === 0) {
      showStatus(el, "Unable to access current tab", "error");
      return;
    }

    chrome.scripting.executeScript(
      {
        target: { tabId: tabs[0].id },
        function: getEditableFields
      },
      function(results) {
        if (!results || !results[0]) {
          showStatus(el, "Failed to retrieve fields", "error");
          return;
        }

        const fields = results[0].result;
        if (fields.length === 0) {
          showStatus(el, "No editable fields found", "error");
        } else {
          displayFieldsModal(el, fields);
        }
      }
    );
  });
}

/**
 * Handle auto-remove toggle
 * @param {Object} el - Cached DOM elements
 */
function handleAutoRemoveToggle(el) {
  const isEnabled = el.autoRemove.checked;
  chrome.storage.sync.set({ [CONFIG.STORAGE_KEY]: isEnabled });
  
  const message = isEnabled ? "Auto-remove enabled" : "Auto-remove disabled";
  showStatus(el, message, "success");
}

/**
 * Update field count from current tab
 * @param {Object} el - Cached DOM elements
 * @param {number} tabId - Tab ID
 */
function updateFieldCount(el, tabId) {
  chrome.scripting.executeScript(
    {
      target: { tabId: tabId },
      function: getEditableFields
    },
    function(results) {
      if (results && results[0]) {
        const fields = results[0].result;
        el.fieldCount.textContent = fields.length;
      }
    }
  );
}

/**
 * Display fields in modal dialog
 * @param {Object} el - Cached DOM elements
 * @param {Array} fields - Array of field objects
 */
function displayFieldsModal(el, fields) {
  const html = fields.map(createFieldRow).join("");
  el.fieldsList.innerHTML = html;
  el.modal.style.display = "block";
}

/**
 * Create HTML row for a field
 * @param {Object} field - Field object
 * @returns {string} HTML string
 */
function createFieldRow(field) {
  const cleanName = field.name.replace(/_/g, "");
  return `<div style="padding: 8px; border-bottom: 1px solid #e0e0e0; font-size: 12px;">${escapeHTML(cleanName)}</div>`;
}

/**
 * Escape HTML special characters for safe display
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHTML(text) {
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  };
  return text.replace(/[&<>"']/g, function(char) {
    return map[char];
  });
}

/**
 * Show status message to user
 * @param {Object} el - Cached DOM elements
 * @param {string} message - Message text
 * @param {string} type - Message type (success, error)
 */
function showStatus(el, message, type = "success") {
  el.statusMsg.textContent = message;
  el.statusMsg.className = "status " + type;
  el.statusMsg.style.display = "block";

  setTimeout(function() {
    el.statusMsg.style.display = "none";
  }, CONFIG.STATUS_TIMEOUT);
}

/**
 * Disable all control buttons
 * @param {Object} el - Cached DOM elements
 */
function disableControls(el) {
  el.clearBtn.disabled = true;
  el.listBtn.disabled = true;
  el.autoRemove.disabled = true;
}

/**
 * Handle script execution results
 * @param {Object} el - Cached DOM elements
 * @param {Array} results - Script results
 * @param {string} action - Action name
 */
function handleScriptResults(el, results, action) {
  if (results && results[0] && typeof results[0].result === "number") {
    showStatus(el, `${action} ${results[0].result} field(s)`, "success");
  } else {
    showStatus(el, "Operation failed or no fields found", "error");
  }
}

/**
 * Get editable fields from current page
 * @returns {Array} Array of field objects
 */
function getEditableFields() {
  const fields = [];
  const inputs = document.querySelectorAll('input[type="text"], input[type="number"]');

  inputs.forEach(function(input) {
    if (isInputAccessible(input)) {
      const fieldName = extractFieldName(input);
      fields.push({
        name: fieldName,
        value: input.value,
        type: input.type
      });
    }
  });

  return fields;
}

/**
 * Check if input is accessible and visible
 * @param {HTMLElement} input - Input element
 * @returns {boolean} True if accessible
 */
function isInputAccessible(input) {
  return input.offsetParent !== null && !input.disabled;
}

/**
 * Extract field name from input element
 * @param {HTMLElement} input - Input element
 * @returns {string} Field name
 */
function extractFieldName(input) {
  const parent = input.closest('[class*="interface"], [class*="field"], [class*="input"]') || input.parentElement;
  const text = parent?.textContent || input.placeholder || input.id || "Unknown Field";
  return text.substring(0, CONFIG.FIELD_NAME_LIMIT);
}

/**
 * Clear all editable fields on current page
 * @returns {number} Number of cleared fields
 */
function clearAllFields() {
  const inputs = document.querySelectorAll('input[type="text"], input[type="number"]');
  let clearedCount = 0;

  inputs.forEach(function(input) {
    if (isInputAccessible(input) && input.value !== "") {
      input.value = "";
      triggerInputEvents(input);
      clearedCount++;
    }
  });

  return clearedCount;
}

/**
 * Trigger input events for DOM updates
 * @param {HTMLElement} element - Input element
 */
function triggerInputEvents(element) {
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
}
