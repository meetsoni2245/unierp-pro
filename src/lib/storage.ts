/**
 * Safe Browser Web Storage Service
 * UniERP Authoritative Storage Integrity Controller
 */

// Centralized Inventory Catalog of all Storage Keys in use
export const STORAGE_KEYS = {
  // Local (Persistent across restarts)
  AUTH_TOKEN: "unierp_auth_token",
  USER_CACHE: "unierp_user_cache",
  USER_ROLE: "unierp_user_role",
  DARK_MODE: "darkMode",
  THEME_PREF: "unierp_theme_preference",
  SIDEBAR_STATE: "unierp_sidebar_expanded",
  DASHBOARD_PREF: "unierp_dashboard_controls",

  // Session (Cleared on browser tab closure)
  ADMISSIONS_DRAFT: "unierp_admissions_application_draft",
  ONBOARDING_DRAFT: "unierp_onboarding_wizard_progress",
  TEMP_WIZARD_STATE: "unierp_temp_wizard_state",
  UNSAVED_FORM_PROGRESS: "unierp_unsaved_form_progress",
  TEMPORARY_FILTERS: "unierp_temporary_filters",
};

// Sensitive property blacklist to prevent storing confidential data in local/session blockages
const SENSITIVE_KEYS_BLACKLIST = [
  "password",
  "pin",
  "cvv",
  "ssn",
  "creditcard",
  "financial_records",
  "document_blob",
  "temporary_password",
  "private_key",
];

/**
 * Filter object trees to strip out sensitive data recursively
 */
function sanitizeForSecurity(data: any): any {
  if (!data || typeof data !== "object") return data;

  if (Array.isArray(data)) {
    return data.map(sanitizeForSecurity);
  }

  const sanitized = { ...data };
  for (const k in sanitized) {
    const lowerKey = k.toLowerCase();
    if (SENSITIVE_KEYS_BLACKLIST.some(b => lowerKey.includes(b))) {
      sanitized[k] = "[REDACTED_SECURITY_SANITY]";
    } else if (typeof sanitized[k] === "object") {
      sanitized[k] = sanitizeForSecurity(sanitized[k]);
    }
  }
  return sanitized;
}

/**
 * Safe client-side local memory storage backup when storage drivers are disabled/blocked in specific frames
 */
const inMemoryFallbackStorage = new Map<string, string>();

function isStorageSupported(type: "localStorage" | "sessionStorage"): boolean {
  try {
    const storage = window[type];
    const testKey = "__storage_test__";
    storage.setItem(testKey, testKey);
    storage.removeItem(testKey);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Safe LocalStorage Controller
 */
export const safeLocalStorage = {
  getItem<T = any>(key: string, defaultValue: T): T {
    try {
      if (isStorageSupported("localStorage")) {
        const item = window.localStorage.getItem(key);
        if (item === null) return defaultValue;
        return JSON.parse(item) as T;
      } else {
        const item = inMemoryFallbackStorage.get(key);
        if (item === undefined) return defaultValue;
        return JSON.parse(item) as T;
      }
    } catch (err) {
      console.warn(`[SafeLocalStorage] Corrupted key "${key}" detected. Reverting to fallback.`, err);
      return defaultValue;
    }
  },

  setItem<T = any>(key: string, value: T): boolean {
    try {
      const sanitized = sanitizeForSecurity(value);
      const serialized = JSON.stringify(sanitized);
      
      if (isStorageSupported("localStorage")) {
        window.localStorage.setItem(key, serialized);
      } else {
        inMemoryFallbackStorage.set(key, serialized);
      }
      return true;
    } catch (err) {
      console.error(`[SafeLocalStorage] Write failed for key "${key}". Storage full or blocked.`, err);
      return false;
    }
  },

  removeItem(key: string): void {
    try {
      if (isStorageSupported("localStorage")) {
        window.localStorage.removeItem(key);
      } else {
        inMemoryFallbackStorage.delete(key);
      }
    } catch (err) {
      console.warn(`[SafeLocalStorage] Remove failed for key "${key}".`, err);
    }
  },

  clear(): void {
    try {
      if (isStorageSupported("localStorage")) {
        window.localStorage.clear();
      } else {
        inMemoryFallbackStorage.clear();
      }
    } catch (err) {
      console.warn("[SafeLocalStorage] Clean purge crashed.", err);
    }
  }
};

/**
 * Safe SessionStorage Controller
 */
export const safeSessionStorage = {
  getItem<T = any>(key: string, defaultValue: T): T {
    try {
      if (isStorageSupported("sessionStorage")) {
        const item = window.sessionStorage.getItem(key);
        if (item === null) return defaultValue;
        return JSON.parse(item) as T;
      } else {
        // Fallback to local memory map which lasts for page lifetime
        const item = inMemoryFallbackStorage.get(`session_${key}`);
        if (item === undefined) return defaultValue;
        return JSON.parse(item) as T;
      }
    } catch (err) {
      console.warn(`[SafeSessionStorage] Corrupted session key "${key}". Reverting.`, err);
      return defaultValue;
    }
  },

  setItem<T = any>(key: string, value: T): boolean {
    try {
      const sanitized = sanitizeForSecurity(value);
      const serialized = JSON.stringify(sanitized);

      if (isStorageSupported("sessionStorage")) {
        window.sessionStorage.setItem(key, serialized);
      } else {
        inMemoryFallbackStorage.set(`session_${key}`, serialized);
      }
      return true;
    } catch (err) {
      console.error(`[SafeSessionStorage] Write failed for key "${key}".`, err);
      return false;
    }
  },

  removeItem(key: string): void {
    try {
      if (isStorageSupported("sessionStorage")) {
        window.sessionStorage.removeItem(key);
      } else {
        inMemoryFallbackStorage.delete(`session_${key}`);
      }
    } catch (err) {
      console.warn(`[SafeSessionStorage] Remove failed for key "${key}".`, err);
    }
  },

  clear(): void {
    try {
      if (isStorageSupported("sessionStorage")) {
        window.sessionStorage.clear();
      } else {
        // Clear all session specific in-memory registers
        for (const k of inMemoryFallbackStorage.keys()) {
          if (k.startsWith("session_")) {
            inMemoryFallbackStorage.delete(k);
          }
        }
      }
    } catch (err) {
      console.warn("[SafeSessionStorage] Clean purge failed.", err);
    }
  }
};
