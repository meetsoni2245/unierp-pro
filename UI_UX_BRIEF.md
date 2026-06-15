# UI/UX Design Brief

## System: UniERP Pro
**Author:** AI Coding Agent  
**Date:** June 5, 2026  
**Status:** Baseline Established  
**Version:** 1.0.0  

---

## 1. Visual Identity & Design System

UniERP Pro is designed with an **Apple-inspired, high-contrast, minimalist aesthetic**. It moves away from cluttered enterprise dashboards, prioritizing generous negative space, refined typography, and purposeful motion.

### 1.1 Color Palette
The platform uses an elegant, light-centric theme constructed with soft off-whites and slate grays, highlighted by precise semantic colors:

*   **Primary Background / Canvas:** `bg-slate-50` (`#F8FAFC`) to `bg-white` (`#FFFFFF`)
*   **Primary Text:** `text-gray-900` (`#111827`)
*   **Secondary Text / Subtitles:** `text-slate-500` (`#64748B`)
*   **Border Accents:** `border-slate-200/80` (`#E2E8F0` with opacity)
*   **System Brand / Primary Action Color:** Deep obsidian Indigo `bg-slate-900` (`#0F172A`)
*   **Semantic Feedback Colors:**
    *   *Success:* Soft emerald (`bg-emerald-50 text-emerald-700 border-emerald-200`)
    *   *Warning/Risk:* Soft amber (`bg-amber-50 text-amber-700 border-amber-200`)
    *   *Danger:* Crisp rose (`bg-rose-50 text-rose-700 border-rose-200`)

---

## 2. Typography & Font Strategy

To create vertical rhythm and visual structure, UniERP Pro utilizes dual-font pairings:

*   **Primary UI and Body Copy:** **Inter** (sans-serif)
    *   *Usage:* Navigation links, form fields, lists, buttons, and descriptive body paragraphs.
    *   *Formatting:* Standard weight `font-normal tracking-normal` and semibold weight `font-semibold tracking-tight`.
*   **Display Header Typography:** **Space Grotesk** (sans-serif display) or **Outfit**
    *   *Usage:* Page titles, main application module greetings, card titles, and high-visibility statistic values.
    *   *Formatting:* Bold display headers styled with `font-bold tracking-tight text-slate-900`.
*   **Tech-Focused Accents & System Metadata:** **JetBrains Mono** or **Fira Code** (monoscale)
    *   *Usage:* Verification hashes, QR tokens, system stats, table codes, grades, attendance ratios, and timestamp details.
    *   *Formatting:* Sized with `text-xs font-mono tracking-wider uppercase text-slate-500`.

---

## 3. Layout & Structure

The interface relies on a single-column or fluid grid structural approach:

*   **Global Layout Frame:** Bound inside a responsive shell (`max-w-7xl mx-auto px-4 md:px-8 py-6`) to prevent screen-stretching on large high-density monitors.
*   **Adaptive Grid Configurations:** Uses Tailwind responsive prefixes (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`) to accommodate screen sizes from small touch targets to wide desktop monitors.
*   **Bento Card Structure:** Grouped content is structured into clean, individual, high-contrast flat cards with a subtle default shadow (`shadow-sm`) and micro-thin borders (`border border-slate-100`).
*   **Executive Focal Point Layout:** Highlights the highest-priority "action-required exception" at the top of the interface block. Set within a high-contrast theme border (e.g., dual-stroke amber container or subtle pulse icons) to capture the user's attention in under 2 seconds.
*   **Category-Slices & Multi-Tab Filter Bars:** Replaces continuous, lengthy spreadsheets with compact tab-switchers. This categorizes tasks (Academic, Finance, Medical) into separate, bite-sized streams to prevent information overload.
*   **Reassurance Empty States:** Implements descriptive cards with a checkmark indicator instead of a blank panel when an entire action-class has been cleared. This instills user confidence and completes the task feedback loop.
*   **Actionable Trigger Cards:** Formulates attention list items as small sub-enclosures including name, department indicators, exact risk labels (bold tags), a light descriptive bio, and immediate remediation buttons.

---

## 4. Interaction, Animation & Motion Principles

All animations are executed using the modern `motion` animation library (imported from `motion/react`). Transition timings are short and snappy:

*   **Staggered Entrances:** Cards and list elements enter the viewport with a subtle offset delay (`delay: index * 0.05`), animating from lower opacity $\rightarrow$ full opacity (`opacity: [0, 1]`) and gliding slightly upward (`y: [6, 0]`).
*   **Micro-Interaction Feedback:** Interactive targets (such as primary control buttons, tabs, selection inputs, and menu buttons) respond elegantly to cursor engagements:
    *   *Hover Transitions:* `hover:scale-[1.012]` or standard background crossfades (`transition-colors duration-200`).
    *   *Tap/Click States:* Subtle compression feedback `whileTap={{ scale: 0.985 }}`.
*   **Transitions:** Route changes and dialog popovers default to ease-out curve transitions (`duration: 0.3`, `ease: "easeOut"`).

---

## 5. Mobile Responsive Guidelines

UniERP Pro works seamlessly across both desktop browsers and mobile touchpoints:

*   **Touch Targets:** Handlers, form inputs, buttons, and selective check toggles are structured with a minimum size height of `44px` to prevent misclicks on touch interfaces.
*   **Fluid Margins:** Mobile padding defaults to compact sizing (`px-4 py-4`) and smoothly scales into desktop dimensions (`md:px-8 md:py-6`) to maximize real estate without causing layout crowding.
*   **Card Wrapping:** Tables collapse into adaptive grid lists or touch-scrolling cards on small viewport widths.
