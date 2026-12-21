# Dashboard update

## Design direction

The dashboard is a browser library: a place to put a project away and return to it. It opens on Workspaces. Navigation is grouped by Library, Browser, and Preferences; features have their own modules and screens. A selected workspace opens in a detail pane with saved tabs grouped by window. Recovery uses the same list-and-detail language for dated snapshots.

Tokens: navy rail #172D46, canvas #F6F7F9, paper #FFFFFF, ink #213249, muted slate #738095, action blue #365CC8. Locally available Bahnschrift provides a compact heading rhythm; Segoe UI Variable/Text is used for controls and tab metadata. There are no remote font requests. Theme tokens cover light/dark/system preferences.

The old prominent shortcut promotion and repeated advice cards were removed. Shortcuts now belong in the navigation view or dedicated settings. The one illustrative motif is a pair of browser tabs, used to identify saved collections and explain the first-run empty state. Color identifies collections instead of decorating unrelated statistics. Boundaries and dividers separate saved collections, windows, and tab rows.

Layout:

```
Navigation      Breadcrumbs                              Settings / Export
                Workspaces
                Saved workspaces                        New workspace
                ┌────────────────┬─────────────────────────────────────┐
                │ Filter library │ Selected collection                 │
                │ Saved sets     │ Name / Note / Edit / Export / Delete │
                │                │ Saved tab count      Open workspace │
                │                │ Window 1: saved tabs                │
                │                │ Window 2: saved tabs                │
                └────────────────┴─────────────────────────────────────┘
```

At narrow widths, navigation and workspace selection scroll horizontally and the detail pane stacks below. Native modal dialogs trap focus, restore focus on close, and handle Escape. Text fields receive initial focus. Dialog tab lists have bounded scrolling and restoration options stay accessible. Visible focus, labels, status announcements, reduced motion, and confirmation screens are included.

## Implemented behaviors

- Workspaces: selected web-tab capture; name, note, color; rename and edit; explicit tab replacement; JSON export; deletion confirmation. Opening supports selected entries, exact URL reuse, separate saved windows, pin restoration, progress and cancellation. Current tabs are never closed by restore.
- Recovery: off by default, automatic intervals of 5/15/30/60 minutes, manual snapshots, changed-state detection, timestamped history, preview, export, delete, and configurable expiry. Physical expiry runs during minute checkpoints even when automatic capture is off.
- Duplicate cleanup: exact full-address comparison, pinned/audio/current-tab protection, one surviving copy, explicit reviewed selection and confirmation, a pre-cleanup recovery snapshot, and state revalidation before closure. If the recovery copy cannot be saved, cleanup stops before closing tabs.
- Recently closed: optional sessions permission requested directly from an enable-button gesture; Chrome session preview; native restore; access removal. No remote session/device API is queried. Unsupported/private entries are excluded.

## Limits and privacy

30 workspaces; 200 web tabs per collection; 20 retained recovery snapshots; 3 MB total library payload. Oversized capture is refused, with a visible automatic-backup error where relevant. Browser settings, private tabs, unsupported schemes and credential-bearing URLs are excluded. Workspace/snapshot URLs include query parameters and fragments, unlike redacted analytics. Exports may contain sensitive URLs/titles.

Recovery is periodic, not a guarantee of capturing the last action before a crash. It restores addresses and pin/window associations, not login state, unsaved content, tab groups or exact window geometry. Snapshot persistence does not survive uninstalling the extension. A restore job survives worker suspension in session storage and resumes on the next checkpoint; it does not survive a browser restart. Opened tabs remain after cancellation. Individual failures are counted and shown without claiming those tabs were restored.

## Verification

26 automated tests cover navigation, packaging, event serialization, settings and sender validation, analytics, workspace CRUD, URL scheme/credential checks, exact duplicate matching, snapshot opt-in/change detection/expiry, restore reuse/cancellation/errors, protected duplicate cleanup with pre-cleanup backup, and optional recently closed access.

Browser verification used the dev-only `/tests/ui-fixture.html` page with explicitly labeled synthetic data. Checked populated workspace selection, creation, selective restore preview and result, recovery timeline, duplicate selection/confirmation, light and dark themes, and 390px responsive layout. Caught and corrected dialog focus and restore-list height during this pass. The fixture and its mock APIs are not included in the production bundle. Screenshots in `docs/screenshots` show synthetic verification data, not the user's tabs.

Still required before release: native installed-Chrome permission prompts, shortcut assignment, real cross-window restoration, service-worker termination/restart, restored pins, large-library profiling, and screen-reader testing. Do not treat mocked APIs as evidence that native Chrome lifecycle behaviors have been tested.

Runtime reliability and the dedicated dashboard key were updated in version 1.0.1; see [runtime audit](RUNTIME_AUDIT.md). Native Chrome inspection in that follow-up stopped at browser URL verification, so its installed-extension checks remain unverified.
