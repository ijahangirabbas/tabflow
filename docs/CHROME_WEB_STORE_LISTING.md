# Chrome Web Store Listing & Submission Guide

Review every item below before uploading `release/tabflow-v1.0.3.zip` in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).

---

## 1. Store Listing Copy

- **Extension Name:** `TabFlow: Switch to Previous Tab & Workspaces` (44 / 45 chars)
  - *Note:* Other extensions in the ecosystem use similar names (see [PRODUCTION_REVIEW.md](PRODUCTION_REVIEW.md)). Confirm trademark/brand availability before final publication.
- **Category:** Productivity → Workflow & Planning (or Tools)
- **Language:** English
- **Short Description (120 / 132 chars):**
  > Keyboard shortcut to jump back to your previous tab, plus saved workspaces, snapshots, and duplicate review. Local-only.

### Detailed Description
```text
Return to the exact tab you were just using — without hunting across windows.

TabFlow is a fast, local-first Chrome extension built for keyboard navigation and calm tab organization. Everything stays on your device. No account, no cloud sync, no ads, and no telemetry.

KEY FEATURES

• Instant Keyboard Tab Switching
  - Alt+S returns to your previous active tab (press again to toggle back).
  - Alt+Shift+2 and Alt+Shift+3 jump directly to your 2nd and 3rd most recently used tabs across windows.
  - Alt+Shift+D opens or focuses the TabFlow dashboard.
  - Optional shortcuts in Chrome settings let you bind jumps 4–9, an alternate previous-tab key, the on-demand numbered trail overlay, and cross-window tab search.

• Saved Workspaces
  - Save selected web tabs into named, color-coded workspaces with optional notes.
  - Preview tabs before restoring, reuse exact URLs that are already open, optionally restore into separate windows, and cancel in-progress restores anytime.
  - Export workspaces as portable JSON files.

• Recovery Snapshots (Opt-In)
  - Enable automatic snapshots every 5, 15, 30, or 60 minutes, or save manual copies anytime.
  - Identical automatic copies are skipped. Keeps up to 20 snapshots with configurable 1–30 day retention.

• Safe Duplicate Review
  - Compare exact full addresses (preserving query strings) across windows.
  - Active, pinned, and audio-playing tabs are automatically protected, and one surviving copy is always kept.
  - A recovery snapshot is saved automatically before closing selected duplicates.

• Recently Closed Sessions (Optional Permission)
  - Grant Chrome's optional sessions permission only if you want to preview and reopen recently closed tabs and windows inside TabFlow. Revoke it anytime.

• Optional Local Activity Insights
  - Off by default. When enabled, track approximate active time, daily counts, and a recent switch timeline with query strings and fragments stripped from analytics URLs.

PRIVACY & PERMISSIONS

• Incognito is disabled ("not_allowed").
• No persistent content script runs on every website — the switcher overlay loads on demand via activeTab only when triggered by a shortcut.
• No remote code, no external font requests, and no data leaves your browser.
• All local storage is restricted to trusted extension contexts.

LIMITATIONS

• Chrome permits at most four suggested default shortcuts; additional commands can be assigned at chrome://extensions/shortcuts.
• Workspaces and snapshots preserve URLs, titles, pin states, and window grouping — not unsaved form inputs, login sessions, scroll positions, or tab groups.
• Existing browser-internal pages (chrome://, Web Store, etc.) restrict overlay injection; TabFlow opens its dashboard fallback on those pages.
```

---

## 2. Single Purpose Statement (Privacy tab)

> TabFlow helps users navigate between recently used browser tabs with keyboard shortcuts and organize or recover their open Chrome tabs locally.

---

## 3. Permission Justifications (Privacy tab)

| Permission | Justification to paste into Web Store dashboard |
| :--- | :--- |
| `tabs` | Required to query open tab titles, URLs, window IDs, pin/audio state, and `lastAccessed` timestamps to provide MRU tab switching, search, workspace saving, duplicate review, and tab activation. |
| `storage` | Required to store active session MRU state (`chrome.storage.session`) and user preferences, saved workspaces, recovery snapshots, and optional local browsing activity (`chrome.storage.local`). |
| `alarms` | Required to run periodic 1-minute checkpoints for optional activity duration/pruning, resuming interrupted restores, and opt-in automatic recovery snapshots. |
| `idle` | Required so optional browsing activity tracking pauses automatically when the user is idle or locks the screen. |
| `activeTab` | Required to temporarily access the currently active tab only when the user invokes the tab-trail or search overlay shortcut, avoiding broad persistent host permissions. |
| `scripting` | Required to inject the local, bundled switcher overlay into the active page on demand when triggered by a user shortcut. |
| `sessions` *(optional)* | Requested only when the user explicitly clicks "Enable recently closed tabs," allowing TabFlow to display and reopen Chrome's local recently closed tabs and windows. |

- **Remote code:** Select **No, I am not using remote code.**
- **Host permissions:** None requested.
- **Web accessible resources:** None declared.

---

## 4. Data Usage Disclosures (Privacy tab)

Confirm carefully against [PRIVACY.md](../PRIVACY.md):
- Does this extension **collect or transmit** user data off-device? **No** (all storage is local to the user's Chrome profile via `chrome.storage.session` / `chrome.storage.local`).
- Because the extension handles `Web history` / `Website content` locally for tab titles/URLs, confirm the current Chrome Web Store dashboard wording when submitting: declare accurately how titles/URLs are processed locally on-device and never transmitted or sold, and certify the three Limited Use compliance checkboxes.

---

## 5. Graphic Assets

| Asset | Required Size | Status |
| :--- | :--- | :--- |
| Store icon | 128 × 128 PNG | Ready: [`store-assets/icon-128.png`](../store-assets/icon-128.png) |
| Small promo tile | 440 × 280 PNG | Ready: [`store-assets/promo-small-440x280.png`](../store-assets/promo-small-440x280.png) |
| Screenshots (1–5 required) | 1280 × 800 or 640 × 400 PNG/JPG | **TODO (capture from real installed Chrome!)** — recommended shots: (1) Workspaces light/glass view, (2) Dark mode glass view, (3) Open tabs & Recent trail, (4) Recovery snapshots, (5) Duplicates review + Shortcuts status |
| Marquee promo tile (optional) | 1400 × 560 PNG | Optional |

---

## 6. Pre-Submission Checklist (Do Not Skip)

- [ ] Complete all native installed-Chrome tests in [CHROME_QA.md](CHROME_QA.md) (mocked Node tests do **not** verify Chrome permission prompts, shortcut collisions, worker suspension, or overlay rendering on real HTTPS/CSP sites).
- [x] Fill in publisher details in [PRIVACY.md](../PRIVACY.md) and [docs/privacy.html](privacy.html) (`Jeem Labs`, `thejeemlabs@gmail.com`, `December 22, 2026`).
- [ ] Push this repo to `https://github.com/ijahangirabbas/tabflow`, enable GitHub Pages (`main` → `/docs`), and enter **`https://ijahangirabbas.github.io/tabflow/privacy.html`** in the Developer Dashboard.
- [ ] Capture 3–5 clean **1280×800** screenshots from the real installed extension (avoid showing personal tabs/emails).
- [ ] Confirm brand name availability (`TabFlow`) and enter support email `thejeemlabs@gmail.com` in the Developer Dashboard.
- [ ] Run `npm run package` to generate a fresh `release/tabflow-v1.0.3.zip` (built strictly from `dist/`) and verify `release/tabflow-v1.0.3.sha256`.
- [ ] Upload `release/tabflow-v1.0.3.zip` in the Developer Dashboard and complete verification.
