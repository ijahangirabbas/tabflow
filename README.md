<div align="center">

<img src="docs/assets/tabflow-logo.png" alt="TabFlow logo" width="128" height="128" />

# TabFlow

**Keyboard-first previous tab switcher and local workspaces for Chrome**

<a href="https://chromewebstore.google.com/detail/tabflow/mhibinnmahppiepmfobjjieomigpoobm">
  <img src="docs/assets/chrome-web-store-cta.png" alt="Install on Chrome Web Store" width="460" height="68" />
</a>

<p>
  <a href="https://chromewebstore.google.com/detail/tabflow/mhibinnmahppiepmfobjjieomigpoobm"><img alt="Chrome Web Store" src="https://img.shields.io/badge/Chrome%20Web%20Store-Install-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" /></a>
  <a href="https://www.jahangirabbas.com/tabflow"><img alt="Product page" src="https://img.shields.io/badge/Product%20Page-jahangirabbas.com-0A66C2?style=for-the-badge&logo=vercel&logoColor=white" /></a>
  <a href="https://ijahangirabbas.github.io/tabflow/"><img alt="GitHub Pages" src="https://img.shields.io/badge/GitHub%20Pages-tabflow-181717?style=for-the-badge&logo=github&logoColor=white" /></a>
  <a href="https://ijahangirabbas.github.io/tabflow/privacy.html"><img alt="Privacy Policy" src="https://img.shields.io/badge/Privacy-Local--Only-1F8A4C?style=for-the-badge&logo=shieldsdotio&logoColor=white" /></a>
</p>

<p>
  <img alt="Version 1.0.3" src="https://img.shields.io/badge/Version-v1.0.3-3363F2?style=for-the-badge" />
  <img alt="Free" src="https://img.shields.io/badge/Price-Free-success?style=for-the-badge" />
  <img alt="No account required" src="https://img.shields.io/badge/Account-Not%20Required-success?style=for-the-badge&logo=lock&logoColor=white" />
</p>

</div>

TabFlow is a local-first Chrome extension for returning to recently used tabs across windows, saving named workspaces, reviewing duplicate tabs, and recovering tab collections.

## Product preview

<div align="center">

<img src="docs/assets/workspaces-light.jpg" alt="TabFlow workspaces dashboard in light mode" width="860" />

<img src="docs/assets/workspaces-dark.jpg" alt="TabFlow workspaces dashboard in dark mode" width="860" />

</div>

## Core features

- **Previous-tab switching:** <kbd>Alt</kbd> + <kbd>S</kbd> returns to the previous active tab and toggles back on a second press.
- **Cross-window recent tabs:** <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>2</kbd> and <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>3</kbd> jump to the 2nd and 3rd most recently used open tabs across Chrome windows.
- **Dashboard:** <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>D</kbd> opens or focuses the TabFlow dashboard.
- **Saved workspaces:** Save selected web tabs into named collections, preview them, and restore later.
- **Recovery snapshots:** Optional automatic or manual snapshots for recovering tab collections.
- **Duplicate tab review:** Compare full addresses and close only the copies you review.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| <kbd>Alt</kbd> + <kbd>S</kbd> | Return to the previous active tab; press again to toggle back |
| <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>2</kbd> | Jump to the 2nd most recently used tab across windows |
| <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>3</kbd> | Jump to the 3rd most recently used tab across windows |
| <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>D</kbd> | Open or focus the TabFlow dashboard |

## How TabFlow compares with QuicKey, CLUT, and OneTab

| Product | Primary job | Typical interaction | Tab organization / recovery |
| --- | --- | --- | --- |
| **TabFlow** | Keyboard-first previous-tab switching across windows, plus local workspaces | <kbd>Alt</kbd> + <kbd>S</kbd> for the previous tab; <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>2</kbd> / <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>3</kbd> for the 2nd and 3rd most recent tabs | Saved workspaces, opt-in recovery snapshots, duplicate review, local-only storage, no account |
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
