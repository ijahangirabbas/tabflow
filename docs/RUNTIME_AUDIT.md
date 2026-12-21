# Runtime audit — version 1.0.1

The extension should handle tab navigation through its background service worker as soon as it is loaded. The dashboard is a separate extension page for managing workspaces, recovery, cleanup and settings. It does not need to stay open. A localhost/Vite dashboard is a UI preview and cannot control Chrome tabs.

## What was wrong and what changed

| Finding | Impact | Correction |
| --- | --- | --- |
| No `open-dashboard` command | No dedicated keyboard route into the dashboard | Added Alt+Shift+D as a suggested default; command and popup share one open/focus function |
| Popup fired `tabs.create` and closed immediately | Errors could be lost, and every click created another dashboard | Wait for the worker response, report errors, and reuse an existing dashboard tab |
| MRU updates lived inside analytics focus/idle logic | An idle-reported activation could be skipped even though navigation should still work | Separate navigation module; no dependency on analytics enablement or idle state |
| Activation callbacks queried the current active tab after waiting in the queue | Rapid events could all record the final tab rather than each event's target | Track the activation event's tab ID and preserve queue order |
| Opening the dashboard itself entered recent history | Dashboard visits displaced the user's prior working tabs | Exclude TabFlow's own dashboard from MRU tracking and reconciliation |
| An empty fresh session only learned tabs after later visits | Existing open tabs could look unavailable immediately after loading | On Chrome 121+, seed from actual `lastAccessed` timestamps; older versions learn from visits |
| Page authorization rejected every sender with a tab descriptor | Legitimate extension pages with tab metadata could be rejected | Authorize exact trusted popup/dashboard URLs and extension ID, while rejecting web-page senders |
| UI initialization used one all-or-nothing Promise group | Failure in saved-library loading could also prevent otherwise working tab data from being displayed | Apply successful sections separately and identify the failed section; discard stale refresh responses |
| Overlay delivery lacked acknowledgment | A missing or ineffective listener could look like success | Require explicit acknowledgment, retry injection, then reuse the dashboard fallback |
| Re-injection did not dispose prior controllers | Reloads/repeated injection could leave stale overlays or listeners | Dispose the previous controller, remove orphan overlay roots, and return errors instead of unchecked callbacks |
| Overlay CSS depended on a separate page-linked stylesheet | Presentation depended on asynchronous resource loading in the host page | Bundle the stylesheet and attach it as a constructed stylesheet inside the shadow root |
| Missing alarms were only created on install/startup | A worker wakeup could inherit missing checkpoint/recovery scheduling | Repair missing alarms when the worker loads, without resetting alarms that already exist |
| Unavailable numeric ranks silently did nothing | A user could not distinguish no history from a failed command | Record last-command completion/error for the status panel |
| Shortcuts page referenced configuration controls that were elsewhere | Finding Chrome's actual assignments was unnecessarily difficult | Add Configure shortcuts directly on the page and show an unassigned-dashboard-key warning |

The page authorization and popup lifecycle changes are defensive corrections from source review. They were not proven to be the precise cause in the user's installed Chrome. The regression suite reproduces the idle-state and queued-activation problems using Chrome API mocks. Overlay rendering and host-CSP behavior still require a native installed-Chrome check.

## Shortcuts

- Alt+Shift+1, 2, 3: previous distinct open tabs in MRU order.
- Alt+Shift+D: open/focus dashboard.
- Optional: assign Alt+Shift+Space to Open tab trail; type a number and press Enter.
- Optional: assign search and ranks 4–9 in Chrome settings.

Chrome permits four suggested shortcuts, so the previously suggested trail key is now optional. Existing user assignments may remain in place, and Chrome/OS conflicts may prevent a new suggestion from being assigned. The status panel displays actual keys, not assumptions.

## Validation

Production build and lint pass. All 26 Node tests pass, including:

- Classic content-script packaging, real PNG signatures/dimensions, artifacts and manifest shortcut limits.
- Previous ranks, exact searching, serialized events, private-tab exclusion, sender/settings validation and URL redaction.
- Workspace CRUD, recovery opt-in/deduplication/physical expiry, restore reuse/cancellation/failures, duplicate protections and optional recent-session restore.
- Dashboard command/open-tab reuse, tab-bearing trusted page senders, idle navigation, rapid queued activation IDs, dashboard exclusion, overlay acknowledgment fallback, actual shortcut/pin diagnostics, and cold-worker alarm/history recovery without dashboard interaction.

The Chrome mocks were expanded to model actual tab creation/updates and last-focused window identity. That improves event coverage but does not prove native shortcut registration, activeTab permission delivery, Chrome service-worker suspension, or page-overlay behavior.

## Installed Chrome inspection limitation

The computer-use skill located a Chrome window titled TabFlow Dashboard & Settings. State capture was then stopped by the computer-use tool because it could not confidently determine the current browser URL for its policy checks. No browser inputs, reload, permission changes, installation or security bypass were attempted afterward. This is an inspection limitation, not evidence that the installed extension is now fully working.

## Check the installed copy

1. Reload TabFlow in chrome://extensions. Its version should be 1.0.1 and its loaded directory should be this project's dist folder.
2. Check chrome://extensions/shortcuts for Open or focus the TabFlow dashboard. Assign Alt+Shift+D if unassigned.
3. Open the dashboard through the toolbar popup or the shortcut, then Keyboard shortcuts → Extension status. Check worker response, checkpoint readiness, pin state, assigned keys, and the last command outcome.
4. Close the dashboard and switch between web tabs. Test Alt+Shift+1/2/3 with enough distinct tabs; navigation should not require a dashboard page.
5. Test the optional overlay on an HTTPS page, then a restricted Chrome page. Verify either an acknowledged overlay or the existing dashboard fallback.

References: [Chrome Commands](https://developer.chrome.com/docs/extensions/reference/api/commands), [Tabs and lastAccessed](https://developer.chrome.com/docs/extensions/reference/api/tabs), [Action toolbar settings](https://developer.chrome.com/docs/extensions/reference/api/action).
