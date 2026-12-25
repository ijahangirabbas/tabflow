# TabFlow — Keyboard-First Previous Tab Switcher & Workspaces for Chrome

TabFlow is a local-first Chrome extension for returning to recently used tabs across windows, saving named workspaces, reviewing duplicate tabs, and recovering tab collections.

- **Install:** [Chrome Web Store](https://chromewebstore.google.com/detail/tabflow/mhibinnmahppiepmfobjjieomigpoobm)
- **Product page:** [jahangirabbas.com/tabflow](https://www.jahangirabbas.com/tabflow)
- **Privacy policy:** [TabFlow privacy policy](https://ijahangirabbas.github.io/tabflow/privacy.html)

## Core features

- **Previous-tab switching:** **Alt+S** returns to the previous active tab and toggles back on a second press.
- **Cross-window recent tabs:** **Alt+Shift+2** and **Alt+Shift+3** jump to the 2nd and 3rd most recently used open tabs across Chrome windows.
- **Dashboard:** **Alt+Shift+D** opens or focuses the TabFlow dashboard.
- **Saved workspaces:** Save selected web tabs into named collections, preview them, and restore later.
- **Recovery snapshots:** Optional automatic or manual snapshots for recovering tab collections.
- **Duplicate tab review:** Compare full addresses and close only the copies you review.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| **Alt+S** | Return to the previous active tab; press again to toggle back |
| **Alt+Shift+2** | Jump to the 2nd most recently used tab across windows |
| **Alt+Shift+3** | Jump to the 3rd most recently used tab across windows |
| **Alt+Shift+D** | Open or focus the TabFlow dashboard |

## How TabFlow compares with QuicKey, CLUT, and OneTab

| Product | Primary job | Typical interaction | Tab organization / recovery |
| --- | --- | --- | --- |
| **TabFlow** | Keyboard-first previous-tab switching across windows, plus local workspaces | **Alt+S** for the previous tab; **Alt+Shift+2** / **Alt+Shift+3** for the 2nd and 3rd most recent tabs | Saved workspaces, opt-in recovery snapshots, duplicate review, local-only storage, no account |
| **[QuicKey](https://chromewebstore.google.com/detail/quickey-%E2%80%93-the-quick-tab-s/ldlghkoiihaelfnggonhjnfiabmaficg)** | Search and MRU switching from a popup | MRU list and Quicksilver-style title/URL search; previous/next recent-tab commands | Focused on switching and search rather than named workspaces or recovery snapshots |
| **[CLUT](https://chromewebstore.google.com/detail/clut-cycle-last-used-tabs/cobieddmkhhnbeldhncnfcgcaccmehgn)** | Cycle last-used tabs in MRU order, similar to Alt+Tab | Quick-switch and slower-switch shortcuts that cycle recent tabs across windows | Switching only; no saved workspaces or snapshot recovery in the public listing |
| **[OneTab](https://chromewebstore.google.com/detail/onetab/chphlpgkkbolifaimnlloiipkdnihall)** | Collapse open tabs into a list to reduce clutter and memory use | Click the toolbar icon to convert tabs into a restorable list | Saved tab lists, restore later, optional share-as-web-page; not a previous-tab keyboard switcher |

## Privacy

TabFlow is 100% local-only: no account, no tracking, and no browsing-data upload.
Optional activity tracking is off by default. Full policy: [privacy.html](https://ijahangirabbas.github.io/tabflow/privacy.html).

## Developer setup

Run `npm ci && npm test`.
Open `chrome://extensions`, enable Developer mode, and load this project's `dist/` folder unpacked.
See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for architecture, verification, and troubleshooting.
