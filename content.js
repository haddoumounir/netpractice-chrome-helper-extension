/**
 * NetPractice Helper - Content Script
 * Handles auto-remove functionality on page load
 */

// Configuration
const AUTO_REMOVE_CONFIG = {
  STORAGE_KEY: "autoRemove",
  DELAY_MS: 500
};

/**
 * Initialize auto-remove on page load
 */
chrome.storage.sync.get([AUTO_REMOVE_CONFIG.STORAGE_KEY], function(result) {
  if (result && result[AUTO_REMOVE_CONFIG.STORAGE_KEY]) {
    initAutoRemove();
  }
});

/**
 * Initialize auto-remove functionality
 */
function initAutoRemove() {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoRemoveFields);
  } else {
    autoRemoveFields();
  }
}

/**
 * Auto-remove all field values from page
 */
function autoRemoveFields() {
  setTimeout(function() {
    const inputs = document.querySelectorAll(
      'input[type="text"], input[type="number"]'
    );
    let clearedCount = 0;

    inputs.forEach(function(input) {
      if (isFieldAccessible(input) && hasValue(input)) {
        clearFieldValue(input);
        triggerEvents(input);
        clearedCount++;
      }
    });

    if (clearedCount > 0) {
      logAutoRemovalEvent(clearedCount);
    }
  }, AUTO_REMOVE_CONFIG.DELAY_MS);
}

/**
 * Check if field is accessible and visible
 * @param {HTMLElement} element - Input element
 * @returns {boolean} True if accessible
 */
function isFieldAccessible(element) {
  return element.offsetParent !== null && !element.disabled;
}

/**
 * Check if field has a value
 * @param {HTMLElement} element - Input element
 * @returns {boolean} True if field has value
 */
function hasValue(element) {
  return element.value && element.value.trim() !== "";
}

/**
 * Clear field value
 * @param {HTMLElement} element - Input element
 */
function clearFieldValue(element) {
  element.value = "";
}

/**
 * Trigger input events for DOM framework compatibility
 * @param {HTMLElement} element - Input element
 */
function triggerEvents(element) {
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

/**
 * Log auto-removal event to console
 * @param {number} count - Number of cleared fields
 */
function logAutoRemovalEvent(count) {
  console.log(`[NetPractice Helper] Auto-cleared ${count} field(s)`);
}
