# UI/UX Design System & Theme Catalog (Design.md)

## System: UniERP Pro
**Author:** AI Coding Agent  
**Date:** June 11, 2026  
**Status:** Approved / Active Design Track  
**Version:** 1.0.0  

---

## 1. Design System Rationale

The design system of **UniERP Pro** is engineered to transform traditional, rigid enterprise resource planning layouts into fluid, modern, human-centric interfaces. 

We avoid the typical "AI Slop" style of glowing futuristic grids or generic telemetry lines, and instead construct an interface focused on **Architectural Honesty**, high-contrast light canvases, pristine typography, and intentional spatial rhythm.

---

## 2. Visual Identity & Mood Board

*   **Core Mood:** Swiss / Modernist, precise, high-density yet clear, editorial and scholarly.
*   **Aesthetic Language:** Soft, off-white background canvases, deep charcoal type hierarchies, razor-sharp borders, and high-contrast accent fields.
*   **Negative Space Policy:** Generous breathing padding (e.g., `p-6` or `p-8` container rules) used to isolate key transactional structures, avoiding structural density overlap.

---

## 3. Typography Specification

To maintain a crisp, intellectual hierarchy, we combine two key open-source typography scales loaded via the Google Fonts system:

```css
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Inter:wght@400;500;600&display=swap');
```

### 3.1 Type Scale System

| Custom Token | Font Family | Default Weight | Tailwind Class | Application / Role |
| :--- | :--- | :--- | :--- | :--- |
| **Display Heading** | `Space Grotesk` | `600` (Medium) | `font-sans font-semibold tracking-tight` | Screen titles, digital cards, stats |
| **Body Workspace** | `Inter` | `400` (Regular) | `font-normal tracking-normal text-slate-700` | Fields, lists, descriptions, tables |
| **System Code / Mono** | `JetBrains Mono` | `400` | `font-mono text-xs tracking-tight text-slate-500`| Signatures, keys, audit trail tables, logs |

---

## 4. Color Palette & Functional Tokens

We utilize a clean **Slate Light Theme** built on deep, balanced contrasts. We strictly prohibit generic bright gradients or dark terminal backgrounds unless explicitly specified.

```
┌────────────────────────────────────────────────────────┐
│                      Color Palette                     │
├─────────────────┬─────────────────┬────────────────────┤
│   Canvas Bg     │   Card Face     │   Primary Ink      │
│   #F8FAFC       │   #FFFFFF       │   #0F172A          │
│   (slate-50)    │   (slate-white) │   (slate-900)      │
├─────────────────┼─────────────────┼────────────────────┤
│   Border Accent │   Active Slate  │   Brand Accent     │
│   #E2E8F0       │   #475569       │   #2563EB          │
│   (slate-200)   │   (slate-600)   │   (blue-600)       │
└─────────────────┴─────────────────┴────────────────────┘
```

### 4.1 Tailwind Token Mapping

*   **Global Canvas Body:** `bg-slate-50 text-slate-900`
*   **Card Containers:** `bg-white border border-slate-200/80 shadow-sm rounded-xl`
*   **Primary Type Headers:** `text-slate-900`
*   **Secondary Context Type:** `text-slate-500`
*   **Syllabus & Progression Elements:** `bg-emerald-500 text-emerald-700` for completed; `bg-amber-500` for warnings/in-progress.
*   **Danger, Alert, and Risk Modifiers:** `text-rose-600 bg-rose-50 border-rose-100`

---

## 5. UI Layout Components & Patterns

### 5.1 The Digital Student Companion ID Card
The student identification companion is built using a balanced, asymmetric vertical grid styled to replicate high-end tactile material cards:
```html
<div class="h-64 w-96 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6 relative overflow-hidden shadow-lg">
  <!-- Top Bar: Institution Header -->
  <div class="flex justify-between items-start">
    <div>
      <h4 class="font-sans font-semibold text-sm uppercase tracking-widest text-slate-400">UniERP Pro</h4>
      <p class="font-sans text-xs text-slate-300">Student Identity Card</p>
    </div>
    <div class="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center">
      <!-- Shield Icon -->
    </div>
  </div>

  <!-- Bottom Details & Secure QR -->
  <div class="absolute bottom-6 left-6 right-6 flex justify-between items-end">
    <div>
      <p class="font-sans font-semibold text-lg text-white">Default Student</p>
      <p class="font-mono text-xs text-slate-400">CS-2024-001</p>
      <p class="font-sans text-xs text-slate-300 mt-2">Computer Science • Batch of '24</p>
    </div>
    <!-- Interactive Signature QR Generator Component (Server Hash Encrypted) -->
    <div class="h-16 w-16 bg-white p-1 rounded-md">
      <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=CS-2024-001" alt="Student QR" class="h-full w-full object-contain" />
    </div>
  </div>
</div>
```

### 5.2 Responsive Drag-and-Drop Ingestion Frame
Standardized interactive file zone mapping optimized to intercept malware patterns visually:
*   **Ready State:** Slate-100 dashed boundary with a clean, centered uploads icon and high-contrast instructional prompts.
*   **Hover/Drag State:** Transitions to an active Blue-50 background, a deep Blue-500 border accent, and floating text instructing the user to "Drop file to verify signature."
*   **Blocked State:** Immediate outline flash to Rose-500 with descriptive error tags if executable or oversized patterns are detected during transit.

### 5.3 Semantic Data Visualization (Risk & Progress)
Avoid flashy, unreadable graphs in favor of simple, crisp **D3** or **Recharts** charts integrated directly with Tailwind styles:
*   **Academic Risk Matrix:** A clean scatter plot or minimalist grouped horizontal bar chart highlighting Students with critical warning parameters (e.g., GPA < 2.0 or Attendance < 75%).
*   **Grade Analysis Box:** Interactive trend curves plotting cohort milestones alongside specific peer group averages.

---

## 6. Micro-Interactions & Transitions Rulebook

All element animations and route transits are managed safely using the **`motion/react`** API.

### 6.1 Interactive Motion Rules

1.  **Route Transition Fade:**
    *   *Entrance:* `initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}`
    *   *Duration:* `0.25s`
    *   *Easing Scheme:* `easeOut`
2.  **Card Expansion / Detail Flyouts:**
    *   Hovering triggers a subtle scale rise: `whileHover={{ translateY: -2 }}`
    *   A shadow level transitions seamlessly: `shadow-sm` -> `shadow-md`
3.  **Action Form Feedbacks:**
    *   Submit loading buttons feature a responsive, high-contrast spinning dot sequence inside the label, maintaining perfect target alignment without layout flickering.
