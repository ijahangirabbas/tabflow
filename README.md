# TabFlow — Keyboard-First Previous Tab Switcher & Workspaces for Chrome

TabFlow is a local-first Chrome extension for returning to recently used tabs across windows, saving named workspaces, reviewing duplicate tabs, and recovering tab collections. It needs no account, sends no browsing data to a server, and keeps workspaces and optional activity on the device.

- **Install:** [Chrome Web Store](https://chromewebstore.google.com/detail/tabflow/mhibinnmahppiepmfobjjieomigpoobm)
- **Product page:** [jahangirabbas.com/tabflow](https://www.jahangirabbas.com/tabflow)
- **Privacy policy:** [TabFlow privacy policy](https://ijahangirabbas.github.io/tabflow/privacy.html)
- **Project site:** [ijahangirabbas.github.io/tabflow](https://ijahangirabbas.github.io/tabflow/)
- **Source:** [github.com/ijahangirabbas/tabflow](https://github.com/ijahangirabbas/tabflow)

## What TabFlow does

TabFlow is built for people who keep many Chrome tabs and windows open and want a keyboard route back to the last page they were using. Press **Alt+S** to return to the previous active tab. Use **Alt+Shift+2** and **Alt+Shift+3** to jump to the second and third most recently used tabs across windows. Open the dashboard to save workspaces, restore recovery snapshots, and review duplicate tabs before closing them.

Everything stays local. TabFlow does not require an account, does not include ads or telemetry, and does not upload tab titles or URLs.

## Core features

- **Previous-tab switching:** **Alt+S** returns to the previous active tab and toggles back on a second press.
- **Cross-window recent tabs:** **Alt+Shift+2** and **Alt+Shift+3** jump to the 2nd and 3rd most recently used open tabs across Chrome windows.
- **Saved workspaces:** Save selected web tabs into named, color-coded collections with optional notes. Preview a workspace, reuse tabs that are already open, restore into separate windows, and cancel an in-progress restore.
- **Recovery snapshots:** Optional automatic snapshots every 5, 15, 30, or 60 minutes, plus manual snapshots, with 1/7/14/30-day retention and a maximum of 20 copies.
- **Duplicate tab review:** Compare full addresses, preview copies, protect active/pinned/audio tabs, and save a recovery snapshot before closing a reviewed selection.
- **100% local-only privacy:** No account, no cloud sync, no remote code, and no browsing-data upload. Optional activity tracking is off by default.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| **Alt+S** | Return to the previous active tab; press again to toggle back |
| **Alt+Shift+2** | Jump to the 2nd most recently used tab across windows |
| **Alt+Shift+3** | Jump to the 3rd most recently used tab across windows |
| **Alt+Shift+D** | Open or focus the TabFlow dashboard |

Chrome allows only four suggested default shortcuts. Additional commands can be assigned at `chrome://extensions/shortcuts`, including jumps 4–9, an optional alternate previous-tab key, the numbered trail overlay, and cross-window tab search. Defaults work while Chrome has focus. Chrome may leave a suggested key unassigned when it conflicts with another shortcut.

## How TabFlow compares with QuicKey, CLUT, and OneTab

These products solve related tab problems. The comparison below is factual and limited to publicly documented behavior.

| Product | Primary job | Typical interaction | Tab organization / recovery |
| --- | --- | --- | --- |
| **TabFlow** | Keyboard-first previous-tab switching across windows, plus local workspaces | **Alt+S** for the previous tab; **Alt+Shift+2** / **Alt+Shift+3** for the 2nd and 3rd most recent tabs | Saved workspaces, opt-in recovery snapshots, duplicate review, local-only storage, no account |
| **[QuicKey](https://chromewebstore.google.com/detail/quickey-%E2%80%93-the-quick-tab-s/ldlghkoiihaelfnggonhjnfiabmaficg)** | Search and MRU switching from a popup | MRU list and Quicksilver-style title/URL search; previous/next recent-tab commands | Focused on switching and search rather than named workspaces or recovery snapshots |
| **[CLUT](https://chromewebstore.google.com/detail/clut-cycle-last-used-tabs/cobieddmkhhnbeldhncnfcgcaccmehgn)** | Cycle last-used tabs in MRU order, similar to Alt+Tab | Quick-switch and slower-switch shortcuts that cycle recent tabs across windows | Switching only; no saved workspaces or snapshot recovery in the public listing |
| **[OneTab](https://chromewebstore.google.com/detail/onetab/chphlpgkkbolifaimnlloiipkdnihall)** | Collapse open tabs into a list to reduce clutter and memory use | Click the toolbar icon to convert tabs into a restorable list | Saved tab lists, restore later, optional share-as-web-page; not a previous-tab keyboard switcher |

Choose TabFlow when the main need is getting back to the last tab with a shortcut, then organizing or recovering groups of tabs locally.

## Privacy

TabFlow is local-only. There is no account, no telemetry endpoint, and no cloud upload. Incognito is disabled. The switcher overlay loads only when a shortcut is invoked, using `activeTab` and `scripting`; no content script runs automatically on every site.

Read the full policy: [https://ijahangirabbas.github.io/tabflow/privacy.html](https://ijahangirabbas.github.io/tabflow/privacy.html)

## Developer setup

Use Node 22.12+ (Node 26 was used here), then run `npm ci` and `npm test`. Open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select this project's `dist` folder. After changing source code, run `npm run build` and click Reload on the extension card.

### Run in Chrome

- **Alt+S**: return to the previous active tab.
- **Alt+Shift+D**: open or focus the dashboard.
- **Optional trail shortcut**: assign **Alt+Shift+Space** in Chrome, then **3**, then **Enter**: jump to the third previous distinct open tab. The current tab is excluded. On Chrome 121+, existing tabs can seed the trail using Chrome’s last-accessed timestamps; older Chrome versions learn the trail as you visit tabs. Multi-digit ranks work; Backspace edits, arrows navigate, Escape dismisses.
- **Alt+Shift+2 / Alt+Shift+3**: jump directly to the second / third previous tab.
- **Search**: use All tabs in the portal, or assign a search shortcut in Chrome.
- **Jumps 4–9**: commands are available in Chrome shortcut settings; assign Alt+Shift+4 through Alt+Shift+9 if those keys are free.
- Click the toolbar icon, then **Open dashboard** for the full portal.

Chrome permits only four suggested shortcuts, so Alt+S, Alt+Shift+2, Alt+Shift+3 and the dashboard key are assigned by default. An optional alternate previous-tab command lets you also assign Alt+Shift+1. These are suggested assignments. Visit the portal's Keyboard shortcuts page to check the actual assignments; Chrome may leave conflicting keys unassigned. Defaults operate while Chrome has focus. An arbitrary multi-key sequence cannot be declared as a Chrome command, so the command opens an input surface that accepts the number.

The overlay loads only when invoked through a shortcut, using `activeTab` and `scripting`. No content script runs automatically on every site, and no persistent host permission is requested. On restricted pages or when injection fails, TabFlow opens its portal in a tab. In that fallback, numbers refer to the portal's displayed trail. Browser restarts clear stored tab IDs. On Chrome 121+, the worker rebuilds the initial trail using the current tabs’ last-accessed timestamps. Named workspaces and recovery snapshots persist separately from the recent trail.

Existing installs: after loading version 1.0.2 from `dist`, check `chrome://extensions/shortcuts` once and assign **Alt+S** to **Previous tab (Alt+S; press again to toggle back)** if Chrome retained the older Alt+Shift+1 mapping. Use **In Chrome** scope. Repeated dashboard checks cannot change Chrome’s assigned keys. The popup displays the actual primary shortcut.

### Portal

The dashboard opens on **Workspaces**. Create, rename, color, annotate, update, export and delete saved tab collections. Preview a collection before restoring selected tabs, reuse exact addresses already open, optionally restore separate windows, and stop an in-progress restore.

**Recovery** offers opt-in automatic snapshots at 5/15/30/60-minute intervals, manual snapshots, retention of 1/7/14/30 days, and a maximum of 20 copies. Unchanged automatic copies are skipped. Each collection supports up to 200 web tabs; the complete library is bounded to 3 MB. Exceeding a limit produces an error instead of silently truncating tabs.

**Duplicates** compares full addresses, previews copies, protects active/pinned/audio tabs, and saves a recovery snapshot before closing a reviewed selection. It rechecks addresses and survivors immediately before each close.

**Recently closed** uses Chrome’s native session list after the user grants the optional sessions permission. Access can be removed from the same screen. Chrome supplies at most 25 entries; unsupported/private entries are excluded.

Recent trail, cross-window search, window filters, numeric jump, assigned shortcuts, themes, optional activity, activity export and deletion remain available. The ordinary Vite preview shows an honest empty state because only an installed extension can read Chrome tabs.

`npm run dev` starts the UI preview at `http://localhost:5173/dashboard.html`.

### Modules and adding features

| Module | Responsibility |
| --- | --- |
| `src/background/index.ts` | Synchronous Chrome listener registration and wiring |
| `src/background/queue.ts` | Serializes worker operations; one event cannot overwrite another event's read/modify/write |
| `src/background/navigation.ts` | MRU event tracking independent of analytics, idle state and dashboard lifetime |
| `src/background/diagnostics.ts` | Background readiness, actual shortcuts, pin state and last-command outcome |
| `src/background/tabs.ts` | Chrome tab queries, activation, on-demand overlay and fallback |
| `src/background/analytics.ts` | Foreground/idle checkpoints, local day boundaries and counts |
| `src/background/messages.ts` | Message handler registry, validation and action boundaries |
| `src/features/navigation/model.ts` | Pure ranking and search rules, shared by UI and worker |
| `src/shared/storage.ts` | Session/local separation, settings validation and retention |
| `src/shared/client.ts` | Request/response error handling |
| `src/features/library/model.ts` | Versioned library types, URL validation, duplicate grouping, snapshot retention |
| `src/features/library/service.ts` | Workspace persistence, selected-tab capture, recovery snapshots and storage limits |
| `src/features/library/restore.ts` | Sequential restore batches, reuse, progress, cancellation and worker-resume checkpoint |
| `src/features/library/cleanup.ts` | Safe duplicate closure and optional recently closed sessions |
| `src/dashboard/views/registry.ts` | Portal feature registry |
| `src/dashboard/views/*View.tsx` | Independent feature screens |
| `src/dashboard/components` | Portal data subscription and reusable tab list |
| `src/content` | Shadow-root overlay and keyboard interaction |
| `src/popup` | Small toolbar entry point |

To add a screen, create a component accepting `ViewProps` and register it in `views/registry.ts`. To add worker functionality, create its own module and add handlers in `messages.ts`; register any required Chrome events in `index.ts`. A feature can require changes to shared contracts, permissions, or wiring: modularity limits those changes, it cannot guarantee zero shared edits. Keep Chrome APIs behind worker services and reuse pure feature models. Additional features should not write analytics or navigation state directly from UI components.

### Privacy and data

Activity is **off for new installations**. Existing users retain their saved preference. Tab IDs and active-session clocks live in `chrome.storage.session`; settings and optional retained activity live in `chrome.storage.local`, restricted to trusted extension contexts. Incognito is disabled. No account, telemetry endpoint, remote code or cloud upload is included.

Analytics stores titles, origin/path (without query strings, fragments or credentials), site totals, daily counts and up to 100 recent switch events. Titles and paths may still be sensitive. Switch timelines keep titles and domains, without URLs. Active time is an estimate: it pauses on browser blur/idle and checkpoints every minute, with a 90-second bound on delayed checkpoints. Local midnight boundaries split duration across days. Retention is 1–90 days; turning tracking off keeps existing data until expiry or deletion. Exports contain browsing activity and should be treated as private files. Uninstalling the extension removes its local data.

The legacy version's undated aggregate analytics cannot be truthfully assigned to retention days. They are replaced by date-bucketed totals on migration/pruning; dated daily totals and recent timeline events remain subject to retention. JSON import was removed because the previous raw-storage import had no safe schema or migration contract. Export is supported; validated versioned import is a future feature.

### Verification

`npm test` builds the real bundles and runs thirty Node tests covering ranks, search, classic script packaging, artifact hygiene, `web_accessible_resources` removal, Web Store description length, PNG signatures/dimensions, state isolation, event bursts, private-tab exclusion, settings validation, sender restrictions, activation errors, URL redaction, blur/idle handling, clear-data semantics, restricted-page fallback, and repository checks that reject committed env secrets or remote-code loaders, using a Chrome API mock. `npm run lint` checks source. `npm run package` runs `npm test` and creates `release/tabflow-v1.0.3.zip` plus its SHA-256 checksum strictly from `dist/`. These mocks do not prove Chrome permission grants, shortcut delivery, service-worker suspension or UI rendering.

See [production review and research](docs/PRODUCTION_REVIEW.md), [manual Chrome checks](docs/CHROME_QA.md), [Chrome Web Store listing guide](docs/CHROME_WEB_STORE_LISTING.md), and [privacy policy template](PRIVACY.md) before publishing.

### Workspace and recovery boundaries

Workspace and snapshot addresses include query strings and fragments so restored pages remain accurate. They may contain sensitive values. Analytics continues to redact these parts. Incognito, browser-internal pages and credential-bearing URLs are excluded from saved collections. Restore preserves saved URL, title, pin and window grouping, but not tab groups, exact geometry, page scroll, login state or unsaved forms. Restoring never closes existing tabs. Stopping a restore leaves tabs already opened in place. A suspended worker resumes pending work on the next minute checkpoint; a full browser restart ends the in-progress session job.

Deleting browsing activity keeps your saved library. Delete workspaces/snapshots individually from their review screens. Exported JSON is a portable record of saved addresses; importing it is not implemented yet.

A dev-only UI fixture is available at `/tests/ui-fixture.html` when Vite is running. It contains explicitly labeled synthetic data for layout and interaction verification and is not included in `dist`. See [UI verification notes](docs/DASHBOARD_UPDATE.md).

### Toolbar logo not visible

Open `chrome://extensions`, find TabFlow, and click Reload. Confirm its loaded directory is this project's `dist` folder. In Chrome's puzzle-piece Extensions menu, find TabFlow and click its pin to keep the logo visible beside the address bar. Pinning is controlled by the user; the extension cannot pin itself.

Current toolbar icons are real PNGs at 16, 24, 32, 48 and 128 pixels. The legacy `icon.png` path also contains the current logo as a real PNG; an earlier file was JPEG data with a .png filename, which is unsuitable for an unpacked extension icon. Packaging checks validate PNG signatures and exact dimensions.

### Runtime troubleshooting

After loading `dist`, tab navigation runs through the extension service worker; the dashboard does not have to remain open. Use Alt+Shift+D or the popup’s Open dashboard button to open it. A localhost/Vite preview is not the installed extension and cannot control your Chrome tabs.

Open Keyboard shortcuts in the installed dashboard to see Extension status, including the responding background worker, checkpoint alarm, actual assigned dashboard key, toolbar pin state and last command error. Configure shortcuts opens Chrome’s assignment page directly. Browser/OS conflicts can leave a suggested key unassigned; existing installations may retain earlier user assignments.

See [runtime audit](docs/RUNTIME_AUDIT.md) for the concrete issues found and the limits of this verification.
