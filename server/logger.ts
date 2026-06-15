import fs from "fs";
import path from "path";
import { Request, Response, NextFunction } from "express";

const LOGS_DIR = path.join(process.cwd(), "logs");

// Ensure logs folder exists on application activation
if (!fs.existsSync(LOGS_DIR)) {
  fs.mkdirSync(LOGS_DIR, { recursive: true });
}

export interface LogEntry {
  timestamp: string;
  level: "INFO" | "WARN" | "ERROR" | "AUDIT" | "EVENT";
  category: "access" | "error" | "audit" | "event";
  message: string;
  details?: any;
}

// In-Memory rolling buffers (ring buffer of 200 items max) for live logs streaming in Dashboard
const MAX_MEM_ROWS = 200;
const memoryLogs: Record<string, LogEntry[]> = {
  access: [],
  error: [],
  audit: [],
  event: [],
};

function dispatchToMemory(category: string, entry: LogEntry) {
  const buffer = memoryLogs[category];
  if (!buffer) return;
  buffer.unshift(entry); // Prepend to show latest first
  if (buffer.length > MAX_MEM_ROWS) {
    buffer.pop();
  }
}

// Rotates files when reaching 5MB: shifts .1.log -> .2.log -> .3.log
function writeToLogStream(category: string, entryText: string) {
  const destination = path.join(LOGS_DIR, `${category}.log`);
  try {
    if (fs.existsSync(destination)) {
      const stats = fs.statSync(destination);
      if (stats.size > 5 * 1024 * 1024) { // 5MB limit
        for (let i = 4; i >= 1; i--) {
          const oldRef = path.join(LOGS_DIR, `${category}.${i}.log`);
          const newRef = path.join(LOGS_DIR, `${category}.${i + 1}.log`);
          if (fs.existsSync(oldRef)) {
            fs.renameSync(oldRef, newRef);
          }
        }
        fs.renameSync(destination, path.join(LOGS_DIR, `${category}.1.log`));
      }
    }
    fs.appendFileSync(destination, entryText + "\n", "utf8");
  } catch (err: any) {
    console.error(`[RotatedLogger Exception] Error writing to disk: ${err.message}`);
  }
}

export const appLogger = {
  getMemoryLogs(category: "access" | "error" | "audit" | "event"): LogEntry[] {
    return memoryLogs[category] || [];
  },

  getAllMemoryLogs(): LogEntry[] {
    return [
      ...memoryLogs.access,
      ...memoryLogs.error,
      ...memoryLogs.audit,
      ...memoryLogs.event,
    ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  info(category: "access" | "error" | "audit" | "event", msg: string, details?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: "INFO",
      category,
      message: msg,
      details
    };
    dispatchToMemory(category, entry);
    writeToLogStream(category, JSON.stringify(entry));
  },

  warn(category: "access" | "error" | "audit" | "event", msg: string, details?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: "WARN",
      category,
      message: msg,
      details
    };
    dispatchToMemory(category, entry);
    writeToLogStream(category, JSON.stringify(entry));
  },

  error(msg: string, exception?: any) {
    const errPayload = exception instanceof Error 
      ? { name: exception.name, message: exception.message, stack: exception.stack } 
      : exception;
      
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: "ERROR",
      category: "error",
      message: msg,
      details: errPayload
    };
    dispatchToMemory("error", entry);
    writeToLogStream("error", JSON.stringify(entry));
    console.error(`[AppLogger ERROR] ${msg}`, exception || "");
  },

  audit(userId: number | string, username: string, action: string, msg: string, clientIP?: string, details?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: "AUDIT",
      category: "audit",
      message: `User ${username} (#${userId}) executed [${action}]: ${msg}`,
      details: { userId, username, action, ip: clientIP, ...details }
    };
    dispatchToMemory("audit", entry);
    writeToLogStream("audit", JSON.stringify(entry));
  },

  event(eventName: string, status: "published" | "processed" | "failed", msg: string, details?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: "EVENT",
      category: "event",
      message: `System Event [${eventName}] state changed to [${status}]: ${msg}`,
      details
    };
    dispatchToMemory("event", entry);
    writeToLogStream("event", JSON.stringify(entry));
  }
};

// Express logging middleware
export function expressAccessLogger(req: Request, res: Response, next: NextFunction) {
  const startTime = Date.now();
  res.on("finish", () => {
    const latency = Date.now() - startTime;
    const { method, originalUrl, ip } = req;
    const statusCode = res.statusCode;
    const actor = (req as any).user ? `${(req as any).user.email} (${(req as any).user.role})` : "anonymous";
    const recordMessage = `${method} ${originalUrl} -> HTTP [${statusCode}] executed in ${latency}ms | IP: ${ip} | User: ${actor}`;
    
    appLogger.info("access", recordMessage, {
      method,
      endpoint: originalUrl,
      status: statusCode,
      durationMs: latency,
      ipAddress: ip,
      role: (req as any).user?.role || "guest"
    });
  });
  next();
}
