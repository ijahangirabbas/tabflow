# Production review and product research

Reviewed October 16, 2026. The working implementation is a release candidate foundation, not a Web Store certification. Live installed-Chrome tests and visual QA remain required.

## Latest dashboard update

Workspaces, optional automatic recovery snapshots, duplicate review, and recently closed sessions are now implemented. The roadmap below records the earlier research rationale; its delivery sequence is not a current list of missing features. See [dashboard update](DASHBOARD_UPDATE.md) for behavior, limits and validation. The revised UI has been visually checked with synthetic fixtures at the default desktop viewport and 390px, in light and dark appearance. Native installed-Chrome permission and lifecycle QA remains outstanding.

## Findings fixed

- The old `dist/content.js` began with ES module imports. Manifest content scripts are classic scripts. A separate IIFE build now produces a self-contained production script, with no runtime imports or `process.env` dependency. Packaging has a regression test.
- React previously loaded automatically into every matched site. The overlay now injects only after the user's shortcut, using activeTab; broad persistent host access is removed.
- Concurrent asynchronous callbacks could overwrite storage. Worker mutations now go through a serialized queue.
- Persisting tab IDs and clocks to disk could reuse invalid IDs and count time across restarts. These now use session storage; startup reconciles existing tabs.
- Focus analytics fetched the new URL when committing the old page. Focus metadata is captured before navigation and committed separately, with idle/blur handling and bounded delayed checkpoints.
- Analytics opt-out still collected daily counts. Daily counters now respect the setting, and defaults are opt-in.
- Retention previously affected daily totals but left undated page/domain aggregates indefinitely. New daily page/domain buckets rebuild retained aggregates.
- Switch responses previously claimed success before Chrome activation completed. Errors now return to callers; the target window is read from Chrome rather than trusted from message data.
- Shortcut failures on browser pages previously only logged warnings. They now open the portal.
- Shift+Tab was intercepted by the forward-Tab branch. Backward navigation now works.
- Keyboard count input uses explicit Enter, avoiding ambiguous timeouts for multi-digit values.

## Product direction

Position this as **a reliable keyboard route back to your work**. Analytics supports that job; it should not dominate the product or require an account. New-tab replacement and a web account portal add friction and broader scope; the local extension portal is the best default. Show the actual shortcut, a realistic first-run empty state, and a brief keyboard demonstration in store screenshots.

Design plan used: paper #FFFFFF, canvas #F5F7FB, ink #25364B, muted slate #6C7A8F, navigation blue #365CC8, trail tint #EAF0FD. Segoe UI Variable/Text provides locally available UI typography with no font request. A quiet left navigation, one prominent numbered-jump surface, a dense tab trail, and a small keyboard guide reflect the act of returning to tabs. The numbered trail is functional, not decoration. Light/dark themes, narrow-width layouts, keyboard focus and reduced-motion styles are included. The frontend-design skill guided this work. A browser screenshot review could not be completed because the available browser could not reach the local development server.

## Public evidence and feature priorities

Public posts are qualitative signals, not a representative market survey. Several posts are creator promotions; treat their claims as hypotheses. The independent support request and bug report below are stronger reliability signals.

| Evidence | Observed problem | Suggested response |
| --- | --- | --- |
| [Reddit: long-time SessionBuddy user's reliability problems](https://www.reddit.com/r/chrome/comments/1vwp0bi/extensions_whats_the_best_tab_and_session_manager/) | Wants reliable recovery, continual backups and navigation through live tabs; elaborate grouping is secondary for this user | P1: immutable local snapshots, export and staged restore. Never overwrite the only backup |
| [Reddit: keyboard tab switching discussion](https://www.reddit.com/r/chrome_extensions/comments/1wyvajp/no_need_to_remember_where_you_tabs_are_just/) | A commenter asks what the actual shortcuts do and whether multiple windows work | P0: explicit shortcut instructions, detected assignments, cross-window behavior and short demo |
| [Reddit: recent-files-style switcher creator report](https://www.reddit.com/r/chrome_extensions/comments/1ue5sct/i_made_a_chrome_extension_inspired_by_idestyle/) | Shortcut collisions can leave users without a working command | P0: assigned-key status and direct shortcut-settings entry, now included |
| [Reddit: duplicate-tab tool creator's experience](https://www.reddit.com/r/chrome_extensions/comments/1tb2grk/finally_got_tired_of_duplicate_tabs_and_made_a/) | Repeated pages accumulate during research | P1: preview duplicates, preserve pinned/audio tabs and warn that reopening cannot restore unsaved page state |
| [Hacker News: Overcoming Tab Overload](https://news.ycombinator.com/item?id=27157225) | Comments describe keeping project context alive and session recovery concerns | P1: named workspaces that preserve task context without requiring tabs to stay open |
| [Hacker News: Sessionic discussion](https://news.ycombinator.com/item?id=37887184) | Discussion includes portable session files and questions about sync behavior | P1: documented, versioned portable export/import; P3: optional encrypted sync only after local recovery works |
| [GitHub: large session restore freeze report](https://github.com/sienori/Tab-Session-Manager/issues/1596) | Reporter describes a freeze restoring roughly 400 tabs; this is a report, not a reproduced defect in TabFlow | P1: staged restore, cancellation, progress, and stress tests before supporting large restores |

### Suggested delivery sequence

1. **Finish release validation:** installed-Chrome tests, profiling with 50/200/500 tabs, screen-reader and visual QA, upgrade migration tests, permission copy and published privacy policy. Current automated checks are not a performance benchmark.
2. **Saved workspaces and recovery:** append-only local snapshots, explicit names, pinned/group/window metadata, export/import schema validation, retention and restore preview. Never promise recovery of unsaved forms, login state or page scroll unless explicitly implemented.
3. **Duplicate review and recently closed:** preview before closing, excluded sites, pinned/audio protections. Ask for optional `sessions` permission only when the user enables recently-closed recovery. Reopening a URL is not full undo.
4. **Persistent side panel:** easier overview on restricted pages, optional `sidePanel` support, keyboard parity, one navigation model shared with popup and portal.
5. **Privacy and power-user improvements:** per-domain analytics exclusions, custom window names, quick website shortcuts, history scope per window, localization and optional settings-only sync.
6. **Only after validation:** task suggestions or opt-in AI grouping. Keep browsing data local by default; make network use visible before enabling it.

Avoid initial scope creep into ad blocking, cloud accounts, automatic destructive cleanup, or compulsory AI. These add permissions and reliability obligations while the primary switching workflow still needs Chrome validation.

## Release gates

- Add a proper data migration version and fixture tests across releases. Current migration intentionally replaces undated legacy aggregates; explain this in release notes.
- Measure local-storage use, establish bucket limits, and show a recoverable quota error. Consider IndexedDB for larger analytics/snapshot stores instead of requesting unlimitedStorage by default.
- Measure the serialized queue under rapid switching; move expensive aggregation off latency-sensitive navigation paths if needed.
- Verify worker termination/restart and alarm recreation on supported Chrome versions. Test cross-window event ordering, closing the focused tab, last-window close, midnight, sleep, long idle and time-zone changes.
- Inspect all permissions and packaged files; remove unused public artwork; verify the supplied PNG icons at actual 16/32/48/128 sizes in Chrome light and dark toolbars. No remote executable code.
- Add CI for clean install, build, lint, packaging checks and worker tests; produce a versioned store zip and checksums from dist only.
- Add documented support contact, public privacy policy, accurate store permission justifications, screenshots and first-run walkthrough. Check product-name availability: other extensions already use variants of TabFlow, as [this public creator post](https://www.reddit.com/r/chrome_extensions/comments/1x78kxb/tabflow_free_open_source_localfirst_tab_dedupe/) illustrates; this is naming research, not legal clearance.
- A future import must whitelist fields, validate version/types/size and URL schemes, preview changes, and avoid executing imported data. It must not overwrite operational session state.

## Chrome references

- [Commands](https://developer.chrome.com/docs/extensions/reference/api/commands): at most four suggested shortcuts; collisions and reserved combinations; defaults scoped to Chrome. This supports opening a numeric input with one command rather than defining arbitrary digit sequences as commands.
- [Content scripts](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts): isolated execution and script injection model.
- [Storage](https://developer.chrome.com/docs/extensions/reference/api/storage): session versus local lifetime, access levels and quotas.
- [activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab): temporary access after a user invokes a command; supports on-demand injection without persistent host permission.
