# Architectural Rules & Code Invariants (rules.md)

## System: UniERP Pro
**Author:** AI Coding Agent  
**Date:** June 11, 2026  
**Status:** Approved / Active Developer Guidelines  
**Version:** 1.0.0  

---

## 1. Document Purpose
This document outlines the strict guidelines, coding invariants, performance locks, and styling practices that developers must adhere to when contributing to the **UniERP Pro** codebase. It acts as an enforceable standard to maintain high-fidelity design standards, reliable database integrity, and maximum security isolation.

---

## 2. Directory Structure & Architecture Integrity

All files must align to our unified monolithic structure:

```
├── /dist/                  # Static production build files
├── /drizzle/               # Compiled database migrations
├── /server/                # (Optional) Separated server utilities or router directories
├── /src/                   # React frontend codebase
│   ├── /components/        # Reusable view cards and core design units
│   ├── /context/           # Dynamic react state providers (auth, theme)
│   ├── /db/                # Drizzle ORM model references and DB driver config
│   │   ├── index.ts        # SQLite driver and connection layer
│   │   └── schema.ts       # Database structural schema definition
│   ├── /lib/               # Setup wrappers (with standard CN helper utilities)
│   ├── /utils/             # Cryptographic parsers and common modules
│   ├── App.tsx             # Primary client-side view manager and layout router
│   ├── index.css           # Global Tailwind system stylesheet
│   └── main.tsx            # Injected client entry point
├── package.json            # Deployment scripts and NPM packages ledger
├── server.ts               # Primary full-stack Express.js server gateway
└── tsconfig.json           # Structural compiler configurations
```

### 2.1 Monolithic Architecture Invariant
UniERP Pro is a **single-port full-stack app**. All client-side React code and Express API routes run on a unified build process, communicating strictly on the single ingress **Port 3000**. No external port setups (such as `5173` or `3001`) are acceptable in active production config files.

---

## 3. SQLite Database & Drizzle ORM Standards

1.  **Drizzle-Type Accuracy:** Double-check table columns in TypeScript against `/src/db/schema.ts` schemas. Ensure type helpers (such as `InferSelectModel` and `InferInsertModel`) map correctly.
2.  **No Direct SQLite Queries:** Avoid accessing the database bypass-style using raw sqlite libraries or strings. All writes and queries must run through the configured Drizzle ORM framework instance:
    ```ts
    // ✅ CORRECT - ORM Schema Compliant
    import { db } from "./src/db";
    import { students } from "./src/db/schema";
    import { eq } from "drizzle-orm";

    const studentRecord = await db.select().from(students).where(eq(students.id, id));
    ```
3.  **Strict Transaction Cascading:** Maintain database relational integrity. When deleting a master record (e.g., a `user` or a `department`), ensure child tables Cascade-delete safely via foreign key relations.

---

## 4. Full-stack Server Standards

1.  **Strict Security Middleware Order:** Register general security headers and Express middlewares *first* before declaring active API routes. Mount static Vite middlewares and catch-all routers *last*:
    ```ts
    const app = express();

    // 1. Core security and parsing
    app.use(cors());
    app.use(express.json({ limit: "2mb" })); // Memory boundary limit
    app.use(cookieParser());

    // 2. Active API Routes
    app.use("/api/auth", authRouter);
    app.use("/api/grades", gradesRouter);

    // 3. Static Assets & Fallbacks (Vite / Dist)
    if (process.env.NODE_ENV !== "production") {
      app.use(vite.middlewares);
    } else {
      app.use(express.static(distPath));
    }
    ```
2.  **Explicit Payload Sandboxing:** Enforce memory and binary constraints on all intake points:
    *   Maximum JSON payloads and file sizes must be restricted to exactly **2 Megabytes** on the Express body-parser level.
    *   All CSV/spreadsheet file buffers must compile against the magic-byte filter to instantly discard binary patterns (EXE, ELF, Mach-O, Java bytecode).

---

## 5. UI/UX Design System Invariants

Every React element must implement our dedicated **Slate Light Theme** declared in `design.md`.

1.  **No Unrequested Theme Switches:** Keep the design streamlined. Avoid implementing multi-preset background variations or toggle switches. Focus engineering on high-fidelity responsive styling for the light canvas.
2.  **Typography Consistency:** Use the appropriate typography pairing to display information:
    *   `Space Grotesk` $\rightarrow$ Display headers, bold metrics, and cards.
    *   `Inter` $\rightarrow$ Narrative paragraphs, forms, and secondary text blocks.
    *   `JetBrains Mono` $\rightarrow$ Security hashes, auditing columns, system tables, and tracking numbers.
3.  **Tailwind Utility Classes Only:** Never write inline HTML `style` attributes or custom external CSS modules. All layouts, border offsets, and element padding systems must use standard Tailwind classes.
4.  **No Custom SVGs:** Cleanly import all icons from the `lucide-react` library.

---

## 6. Testing, Building, & Verification Invariants

1.  **Clean Compile and Build:** Verify that single-stage compilations succeed before deploying:
    ```bash
    npm run build
    ```
    This task must cleanly compile client assets inside `/dist` and bundle Express server-side engines into a single standalone `/dist/server.cjs` file.
2.  **Zero-Error Linter Auditing:** Keep compiler assertions strong. Run `npm run lint` on code revisions and verify that standard TypeScript emits zero static typing errors or unused imports.
3.  **Graceful API Key Loaders:** Never crash the dev server if environment variables (such as the server's `GEMINI_API_KEY`) are omitted from local installs. Perform optional initialization checks and display graceful fallback panels instructing users to configure their secrets in the local control panel:
    ```ts
    // ✅ CORRECT - Optional Initialization Fallback
    export function getAIDiagnosticsClient() {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        console.warn("[UniERP Pro] GEMINI_API_KEY is not defined. AI options will run on safe mockup fallbacks.");
        return null;
      }
      return new GoogleGenAI({ apiKey });
    }
    ```
