import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import rateLimit from "express-rate-limit";
import { Express } from "express";

// General API rate limiter – 1000 requests per 15 minutes per IP
export const generalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000,
  message: { message: "Rate limit exceeded. Please attempt again in 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
});

// Strict authentication rate limiter – 50 requests per 15 minutes per IP
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50,
  message: { message: "Too many authentication attempts. Restricting access for 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
});

// AI endpoints rate limiter – 30 requests per minute per IP
export const aiRateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30,
  message: { message: "AI rate limit exceeded. Please wait a minute before sending more queries." },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
});

export function configureSecurity(app: Express) {
  // Instruct Express to trust reverse proxy headers (such as those from Cloud Run / Nginx)
  app.set("trust proxy", 1);

  // Gzip compression for production payload delivery
  app.use(compression());

  // CORS configuration: explicit allowlist via env or dynamic origin validation
  // Never return wildcard '*' with credentials: true as browsers reject it.
  const envCorsOrigin = process.env.CORS_ORIGIN;
  const allowedOrigins = envCorsOrigin
    ? envCorsOrigin.split(",").map((o) => o.trim()).filter(Boolean)
    : [];

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (like same-origin, curl, mobile apps)
        if (!origin) {
          return callback(null, true);
        }

        // If explicit allowlist is configured via environment variable
        if (allowedOrigins.length > 0) {
          if (allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
            // Reflect specific requesting origin rather than '*' when credentials are true
            return callback(null, origin);
          }
          return callback(null, false);
        }

        // Fallback when CORS_ORIGIN is not configured:
        // Dynamically reflect requesting origin so credentials: true works safely without wildcard
        return callback(null, origin);
      },
      methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      credentials: true,
    })
  );

  const isProd = process.env.NODE_ENV === "production";

  // Content Security Policy and additional security headers with Helmet
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: isProd
            ? ["'self'", "https://apis.google.com"]
            : ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://apis.google.com"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          imgSrc: ["'self'", "data:", "https:", "http:", "referrerpolicy"],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          connectSrc: ["'self'", "https:", "wss:", "ws:"],
          frameAncestors: [
            "'self'",
            "https://aistudio.google.com",
            "https://*.google.com"
          ],
        },
      },
      frameguard: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  // Avoid fingerprinting
  app.disable("x-powered-by");

  // Single middleware stack rate limiting configuration
  app.use("/api/", generalRateLimiter);
  app.use("/api/auth/", authRateLimiter);
  app.use("/api/login", authRateLimiter);
}
