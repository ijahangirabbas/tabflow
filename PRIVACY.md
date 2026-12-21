# TabFlow Privacy Policy

**Effective date:** December 22, 2026  
**Publisher:** Jeem Labs  
**Contact:** [thejeemlabs@gmail.com](mailto:thejeemlabs@gmail.com)

TabFlow is a local-first Chrome extension for keyboard-driven tab switching, saved workspaces, recovery snapshots, and duplicate tab review. TabFlow does not require an account, does not include analytics or advertising SDKs, and does not send your browsing data to any server operated by Jeem Labs.

## Data processed on your device

- **Open tab metadata (`tabs` permission):** Used in your browser to build the most-recently-used tab trail, support cross-window search and numeric jumping, group duplicate URLs, and save tabs when you create a workspace or snapshot. Active tab IDs and session timing live in `chrome.storage.session` and clear when Chrome restarts.
- **Saved workspaces & recovery snapshots (`chrome.storage.local`):** Only created when you save a workspace, trigger a manual snapshot, or turn on optional automatic recovery snapshots. Workspaces and snapshots store tab titles, full URLs (including query strings and fragments so restored pages match what you saved), pin state, and window grouping locally in Chrome. Internal browser pages, incognito tabs, and credential-bearing URLs are excluded.
- **Optional browsing activity tracking (`idle`, `alarms`, `chrome.storage.local`):** **Off by default.** If you enable it in Settings, TabFlow records estimated active duration, daily tab switch/open/close counts, peak open tabs, titles, origin+path (query strings, fragments, and credentials are stripped), and up to 100 recent switch events (domain and title only, no URLs). Tracking pauses when Chrome loses focus or reports idle. You can disable tracking, shorten retention (1–90 days), export, or delete all activity data at any time.
- **Optional recently closed sessions (`sessions` optional permission):** Only requested when you click **Enable recently closed tabs**. When granted, TabFlow reads Chrome's local list of up to 25 recently closed tabs/windows (excluding private and unsupported entries) so you can preview and reopen them. No remote synced device API is queried, and you can revoke the permission directly inside the extension.
- **On-demand overlay (`activeTab`, `scripting` permissions):** When you invoke a switcher shortcut, TabFlow temporarily injects its local overlay into the active page only. No persistent content script runs automatically on websites, and no broad host permissions are requested.

## Incognito / Private browsing

TabFlow sets `"incognito": "not_allowed"` in its manifest. Private windows and incognito tabs are excluded from tab switching, workspaces, recovery snapshots, recently closed previews, and activity tracking.

## Data sharing, sale, and remote transmission

- TabFlow **does not** collect, transmit, sell, rent, or transfer user data to third parties.
- TabFlow **does not** use remote executable code, external fonts, telemetry endpoints, or cloud sync.
- All extension storage uses `TRUSTED_CONTEXTS` access restriction so web pages cannot read extension storage.

## User controls & retention

- **Export:** You can export workspaces, snapshots, and optional activity as local JSON files. Treat exported files as private because they contain titles and URLs.
- **Delete:** You can delete individual workspaces or snapshots, delete all optional activity data, or revoke the optional `sessions` permission directly in TabFlow.
- **Uninstall:** Uninstalling TabFlow removes all data stored by the extension from your Chrome profile.

## Changes to this policy

If TabFlow adds features that change how data is handled, this policy will be updated with a new effective date before the updated extension is released.

## Contact

For privacy questions or support requests, contact **Jeem Labs** at **[thejeemlabs@gmail.com](mailto:thejeemlabs@gmail.com)**.
