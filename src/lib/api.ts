import axios from "axios";
import { safeLocalStorage, STORAGE_KEYS } from "./storage.ts";

// TypeScript cache entry definition
interface CacheEntry {
  data: any;
  headers: any;
  status: number;
  statusText: string;
  expiry: number;
}

// Global in-memory cache store
const apiCache = new Map<string, CacheEntry>();

// Active in-flight promise pool to prevent duplicate simultaneous queries (deduplication)
const inFlightRequests = new Map<string, Promise<any>>();

const api = axios.create({
  baseURL: "/api/v1",
});

// Helper to construct unique cache keys from URL and params
function getCacheKey(config: any): string {
  const paramsStr = config.params ? JSON.stringify(config.params) : "";
  return `${config.method?.toLowerCase()}:${config.url}:${paramsStr}`;
}

api.interceptors.request.use((config) => {
  // Use safe storage with fallback check for older keys
  const token = safeLocalStorage.getItem(STORAGE_KEYS.AUTH_TOKEN, null) || localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Custom response interceptor with caching, deduplication, and auto-invalidation
api.interceptors.request.use(async (config) => {
  const isGet = config.method?.toLowerCase() === "get";
  const bypassCache = config.headers?.["Cache-Control"] === "no-cache" || config.headers?.["pragma"] === "no-cache";

  // 1. Invalidation on Write Operations (Mutations)
  if (!isGet) {
    apiCache.clear(); // Safe full purge on state mutations to maintain strict integrity
    return config;
  }

  if (bypassCache) {
    return config;
  }

  const cacheKey = getCacheKey(config);
  const cached = apiCache.get(cacheKey);

  // 2. Return cached response if still within TTL
  if (cached && Date.now() < cached.expiry) {
    // Return custom adapter response to bypass actual network dispatch
    config.adapter = async () => {
      return {
        data: cached.data,
        headers: cached.headers,
        status: cached.status,
        statusText: cached.statusText,
        config,
      };
    };
    return config;
  }

  // 3. Deduplicate active, in-flight promises
  let inFlightPromise = inFlightRequests.get(cacheKey);
  if (!inFlightPromise) {
    // No active promise, let it proceed naturally but track it
    return config;
  }

  // If there is an active in-flight request, resolve through it
  config.adapter = async () => {
    const res = await inFlightPromise;
    return {
      ...res,
      config,
    };
  };

  return config;
});

// Intercept responses to save successful requests to cache
api.interceptors.response.use(
  (response) => {
    const isGet = response.config.method?.toLowerCase() === "get";
    const bypassCache = response.config.headers?.["Cache-Control"] === "no-cache" || response.config.headers?.["pragma"] === "no-cache";

    if (isGet && !bypassCache && response.status >= 200 && response.status < 300) {
      const cacheKey = getCacheKey(response.config);
      
      // Default TTL: 10 seconds for standard academic operations
      const ttl = 10000; 
      apiCache.set(cacheKey, {
        data: response.data,
        headers: response.headers,
        status: response.status,
        statusText: response.statusText,
        expiry: Date.now() + ttl,
      });

      // Clear the in-flight reference since the query completed
      inFlightRequests.delete(cacheKey);
    }
    
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // 4. Token & Authentication Expiry Interception
    if (error.response && error.response.status === 401) {
      console.warn("[API] Session expired or unauthorized (401). Purging authoritative storage states.");
      safeLocalStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      safeLocalStorage.removeItem(STORAGE_KEYS.USER_CACHE);
      safeLocalStorage.removeItem(STORAGE_KEYS.USER_ROLE);
      
      // Backward compatibility removal
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      
      apiCache.clear();
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    // 5. Automatic Query Failure Robust Retry Engine (Idempotent GET requests only)
    if (originalRequest && originalRequest.method?.toLowerCase() === "get") {
      // Check if retry is appropriate (network issues or internal 5xx errors)
      const isNetworkOrServerError = !error.response || (error.response.status >= 500 && error.response.status <= 599);
      
      if (isNetworkOrServerError) {
        originalRequest._retryCount = originalRequest._retryCount || 0;
        if (originalRequest._retryCount < 2) {
          originalRequest._retryCount += 1;
          const retryDelay = originalRequest._retryCount * 250; // Exponential backoff (250ms, 500ms)
          console.warn(`[API] Retrying GET request to "${originalRequest.url}" (Attempt ${originalRequest._retryCount}/2) in ${retryDelay}ms...`);
          
          await new Promise((resolve) => setTimeout(resolve, retryDelay));
          return api(originalRequest);
        }
      }
    }

    // Clean up in-flight requests on failures so future queries can run immediately
    if (originalRequest) {
      const cacheKey = getCacheKey(originalRequest);
      inFlightRequests.delete(cacheKey);
    }

    return Promise.reject(error);
  }
);

export default api;
