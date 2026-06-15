# Technical Requirements Document (TRD)

## System: UniERP Pro
**Author:** AI Coding Agent  
**Date:** June 5, 2026  
**Status:** Approved / Architecture Basestacked  
**Version:** 1.0.0  

---

## 1. Architectural Overview

UniERP Pro implements a unified **Monolithic Full-Stack Pattern (Express + Vite + React SPA)** deployed inside a containerized Cloud Run environment. All external ingress traffic is routed through a reverse proxy (nginx) binding exclusively to port `3000`.

### 1.1 Diagram: Key Structural Interfaces

```
   [ Client Browser ] (React SPA / Vite static host)
          │
          ▼
   [ Port: 3000 Ingress (nginx) ]
          │
          ▼
   [ Express.js API Gateway ]
          ├── Middlwares: Security Headers, Request Audit Logger
          ├── Middleware: API Version Negotiator (v1, Host routing)
          ├── Middleware: Secure Sandbox File Upload (Memory Buffer Validation)
          └── Router Endpoints
                │
                ├── [ Drizzle ORM Database Bridge ] ──► [ Local SQLite Engine ]
                └── [ Google GenAI Node SDK Proxy ] ──► [ Gemini API Gateway ]
```

---

## 2. Infrastructure & Environment Configuration

### 2.1 Server Specifications
*   **Routing Ingress Port:** Bound strictly to `3000` (IP: `0.0.0.0`) to accommodate downstream container routing rules.
*   **HMR (Hot Module Replacement):** Globally declared configuration `DISABLE_HMR=true` inside development pipelines to preserve state consistency during hot code swaps.
*   **Production Build Engine:** Runs `npm run build`, producing an optimized production payload with dual assets compilation:
    1.  Vite compiles Frontend App assets inside the standard `/dist` directory.
    2.  `esbuild` compiles TypeScript server files into a standalone CommonJS bundle outputted at `/dist/server.cjs` with full source maps enabled.
*   **Startup Runtime Script:** Powered by `node dist/server.cjs`.

### 2.2 Environment Configurations (`.env.example`)
```env
# Database Credentials
DATABASE_URL=file:./sqlite.db

# Authentication Keys
JWT_SECRET=super_secret_cryptographic_signing_key_77a4

# Core Third-Party Access Secret Keys
GEMINI_API_KEY=

# Application Runtime Setting
NODE_ENV=production
```

---

## 3. Database Schema & Data Integrity Model

UniERP Pro utilizes **SQLite** orchestrated via **Drizzle ORM** type-safe schema declarations.

### 3.1 Schema Interdependencies (ERD Design Spec)

```
                       ┌────────────────┐
                       │     users      │
                       └───────┬────────┘
                               │ (1:1)
                               ▼
                       ┌────────────────┐
                       │    students    │◄─────────────────┐
                       └───────┬────────┘                  │
                               │                           │
         ┌─────────────────────┼─────────────────────┐     │
         │ (Many:1)            │ (Many:1)            │     │
         ▼                     ▼                     ▼     │
  ┌─────────────┐       ┌─────────────┐       ┌─────────────┐
  │ departments │       │   batches   │       │enrollments  │
  └─────────────┘       └─────────────┘       └──┬──────────┘
                                                 │
                                                 ▼
                                        ┌──────────────────┐
                                        │     courses      │
                                        └──────────────────┘
```

### 3.2 Schema Property Definitions
1.  **`users` Table:**
    *   `id`: Primary integer key (auto-increment).
    *   `email`: VarChar (uniqueness indexed).
    *   `password`: BCrypt hash string.
    *   `role`: Text enum constraints (`"admin" | "faculty" | "student"`).
2.  **`students` Table:**
    *   `id`: Primary integer key.
    *   `userId`: ForeignKey referencing `users(id)` (OnDelete Cascade).
    *   `departmentId`: ForeignKey referencing `departments(id)`.
    *   `batchId`: ForeignKey referencing `batches(id)`.
    *   `verificationHash`: Cryptographic UUID for credential integrity.
    *   `isOnboarded`: Boolean flag.
3.  **`transactions` Ledger:**
    *   `id`: Primary Key.
    *   `studentId`: ForeignKey referencing `students(id)`.
    *   `amount`: Real/Numeric double financial accuracy values.
    *   `type`: Text string (`"credit" | "debit"`).
    *   `status`: Text string (`"pending" | "completed"`).

---

## 4. API Design & Version Negotiation Specification

The platform utilizes a dynamic, zero-config negotiation engine implemented at the server root middleware layer.

```ts
const apiVersionNegotiator = (req: Request, res: Response, next: NextFunction) => { ... }
```

### 4.1 Input Ingestion Matrix
The negotiator parses and extracts requested API versions via three primary entry points:

1.  **URI Matching Segment:**
    *   Method pattern: `/api/(v[0-9]+)/`
    *   Matching path: `req.url` matches and rewrites internally.
2.  **Explicit Headers Routing:**
    *   Target key: `X-API-Version`
    *   Interpreted values: `"v1"` or `"1"` (normalizes output key standard).
3.  **Accept Negotation Headers (Content-Type Negotation):**
    *   Target key: `Accept` header.
    *   Academic standard expression: `application/vnd.unierp.v1+json`

### 4.2 Error Handling & Auditing Outputs
*   Unrecognized request versions cause a `400 Bad Request` execution rejection with structured response details.
*   Every successful response injects tracing parameters to allow client developers to audit depletion:
    *   `X-API-Version`: Currently resolved active version (e.g., `v1`).
    *   `X-API-Supported-Versions`: Global array state of current supported engines (`["v1"]`).
    *   `X-API-Deprecated-Versions`: Tracked deprecated versions pending sunset cycles.

---

## 5. Security & Isolation Controls

### 5.1 Sandbox File Ingestion Rules
Bulk processing pathways (e.g., user import utilities `app.post("/api/admin/bulk-import")`) process binary uploads in-memory utilizing strict sandbox enforcement boundaries:

*   **Memory Ceiling Allocation:** Standardized `multer` instances configure strict limits: `fileSize: 2097152` (2 Megabytes maximum) and `files: 1`. Large vectors are safely rejected prior to processing hooks.
*   **Double Extension Mitigation:** Splitting the input on periods is evaluated. Files with segments length $> 2$ (e.g. `import.csv.js`) are blocked immediately to protect native parser modules from multi-vector execution exploits.
*   **MIME/Extension Equivalence Checks:** The filename suffix is verified against `.csv`. Concurrently, incoming multipart headers must exactly match trusted mime pools (`text/csv`, `text/plain`, `application/vnd.ms-excel`).

### 5.2 Executable Isolation Engine
The backend scans the beginning of uploaded buffers for static executable signatures (magic numbers) to prevent system exploits:

| Target Architecture | Key Signature Byte Array | Block Trigger |
| :--- | :--- | :--- |
| **DOS / Windows PE Engine** | `[0x4D, 0x5A]` | "MZ" Header Match |
| **Linux Execution Container** | `[0x7F, 0x45, 0x4C, 0x46]` | ELF Header Match |
| **Java Compiled VM** | `[0xCA, 0xFE, 0xBA, 0xBE]` | CAFEBEBE Header Match |
| **Direct Shell scripts** | `[0x23, 0x21]` | Shebang line ("#!") |
| **macOS Native Mach-O** | `0xFEEDFACE` / `0xFEEDFACF` | Big/Little Endian Match |

*   **Fuzzy Density Analysis:** To catch obfuscated or packed binary components, the buffer undergoes a visual density scan. If non-printable ASCII control characters (excluding standard whitespace, tabs, and carriage returns) represent **more than 5%** of the examined buffer chunk, the file is identified as a dangerous executable vector and blocked.

---

## 6. Development Pipeline & Dependency Lifecycles

### 6.1 Unified Linting Standards
Code quality checks run on top-level compiler instructions via:
```bash
npm run lint # Compiles on tsc --noEmit boundaries
```

### 6.2 CI/CD Audit Workflow (GitHub Actions Integration)
1.  **Continuous Dependency Review:** Scheduled reviews scan modifications on PR branches utilizing `actions/dependency-review-action@v4` targets.
2.  **High-Risk Vulnerability Gate:** Automatic tests trigger `npm audit --audit-level=high` on weekly cron arrays to catch emerging threat dependencies across pre-installed packages.
3.  **Dependabot Automation:** Injects Daily tracking configs (`/.github/dependabot.yml`) to automatically submit upgrade PRs for out-of-date active dependencies securely.
