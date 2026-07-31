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
  withCredentials: true,
});

// Helper to construct unique cache keys from URL and params
function getCacheKey(config: any): string {
  const paramsStr = config.params ? JSON.stringify(config.params) : "";
  return `${config.method?.toLowerCase()}:${config.url}:${paramsStr}`;
}



// Targeted cache invalidation helper
export function invalidateCache(url?: string): void {
  if (!url) {
    apiCache.clear();
    return;
  }

  // Clean path to extract primary resource entity (e.g. "/students/123/finance" -> "students")
  const cleanUrl = url.split("?")[0].replace(/^\/api\/v1/, "");
  const segments = cleanUrl.split("/").filter(Boolean);

  if (segments.length === 0) {
    apiCache.clear();
    return;
  }

  const primaryResource = segments[0].toLowerCase();

  for (const key of apiCache.keys()) {
    const lowerKey = key.toLowerCase();
    if (lowerKey.includes(`/${primaryResource}`)) {
      apiCache.delete(key);
    }
  }
}

export function clearApiCache(): void {
  apiCache.clear();
}

// Custom response interceptor with caching, deduplication, and targeted invalidation
api.interceptors.request.use(async (config) => {
  const token = safeLocalStorage.getItem<string>(STORAGE_KEYS.AUTH_TOKEN, "") || localStorage.getItem("token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const isGet = config.method?.toLowerCase() === "get";
  const bypassCache = config.headers?.["Cache-Control"] === "no-cache" || config.headers?.["pragma"] === "no-cache";

  // 1. Targeted Invalidation on Write Operations (Mutations)
  if (!isGet) {
    invalidateCache(config.url);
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
  if (inFlightPromise) {
    // If there is an active in-flight request, resolve through it
    config.adapter = async () => {
      const res = await inFlightPromise;
      return {
        ...res,
        config,
      };
    };
    return config;
  }

  // Register new in-flight promise for concurrent request deduplication
  let resolveInFlight!: (value: any) => void;
  let rejectInFlight!: (reason?: any) => void;
  const newInFlightPromise = new Promise<any>((resolve, reject) => {
    resolveInFlight = resolve;
    rejectInFlight = reject;
  });
  (newInFlightPromise as any)._resolve = resolveInFlight;
  (newInFlightPromise as any)._reject = rejectInFlight;

  inFlightRequests.set(cacheKey, newInFlightPromise);

  return config;
});

// Intercept responses to save successful requests to cache
api.interceptors.response.use(
  (response) => {
    const isGet = response.config.method?.toLowerCase() === "get";
    const bypassCache = response.config.headers?.["Cache-Control"] === "no-cache" || response.config.headers?.["pragma"] === "no-cache";

    if (!isGet && response.status >= 200 && response.status < 300) {
      invalidateCache(response.config.url);
    }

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

      // Resolve and clear the in-flight reference since the query completed
      const inFlightPromise = inFlightRequests.get(cacheKey);
      if (inFlightPromise && (inFlightPromise as any)._resolve) {
        (inFlightPromise as any)._resolve(response);
      }
      inFlightRequests.delete(cacheKey);
    }

    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // 4. Token & Authentication Expiry Interception with Automatic Refresh Rotation
    if (error.response && error.response.status === 401) {
      if (
        originalRequest &&
        !originalRequest._retryAuth &&
        !originalRequest.url?.includes("/auth/refresh") &&
        !originalRequest.url?.includes("/auth/login")
      ) {
        originalRequest._retryAuth = true;
        try {
          const storedRefreshToken = safeLocalStorage.getItem<string>("unierp_refresh_token", "") || localStorage.getItem("refreshToken");
          const refreshRes = await axios.post(
            "/api/auth/refresh",
            { refreshToken: storedRefreshToken },
            { withCredentials: true }
          );

          if (refreshRes.data?.token) {
            const newToken = refreshRes.data.token;
            safeLocalStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, newToken);
            localStorage.setItem("token", newToken);
            if (refreshRes.data.refreshToken) {
              safeLocalStorage.setItem("unierp_refresh_token", refreshRes.data.refreshToken);
              localStorage.setItem("refreshToken", refreshRes.data.refreshToken);
            }
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
            }
            return api(originalRequest);
          }
        } catch (refreshErr) {
          console.warn("[API] Token refresh attempt failed:", refreshErr);
        }
      }

      console.warn("[API] Session expired or unauthorized (401). Purging authoritative storage states.");
      safeLocalStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      safeLocalStorage.removeItem("unierp_refresh_token");
      safeLocalStorage.removeItem(STORAGE_KEYS.USER_CACHE);
      safeLocalStorage.removeItem(STORAGE_KEYS.USER_ROLE);

      // Backward compatibility removal
      localStorage.removeItem("token");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");

      apiCache.clear();
      const currentPath = window.location.pathname;
      const isPublicRoute = currentPath === "/" || currentPath === "/login" || currentPath.startsWith("/verify");
      if (!isPublicRoute) {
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

    // Clean up and reject in-flight requests on failures so future queries can run immediately
    if (originalRequest) {
      const cacheKey = getCacheKey(originalRequest);
      const inFlightPromise = inFlightRequests.get(cacheKey);
      if (inFlightPromise && (inFlightPromise as any)._reject) {
        (inFlightPromise as any)._reject(error);
      }
      inFlightRequests.delete(cacheKey);
    }

    return Promise.reject(error);
  }
);

export default api;
