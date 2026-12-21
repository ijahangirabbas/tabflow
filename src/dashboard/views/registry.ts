import type { ComponentType } from 'react';
import { FolderOpen, ArchiveRestore, History, Layers, Copy, RotateCcw, Activity, Keyboard, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { WorkspacesView } from './WorkspacesView';
import { RecoveryView } from './RecoveryView';
import { DuplicatesView } from './DuplicatesView';
import { ClosedTabsView } from './ClosedTabsView';
import { ShortcutsView } from './ShortcutsView';
import { SettingsView } from './SettingsView';
import { InsightsView } from './InsightsView';
import type { ViewProps } from './types';
interface PortalView { id: string; label: string; group: 'Library' | 'Browser' | 'Preferences'; icon: LucideIcon; description: string; component?: ComponentType<ViewProps> }
/** Features register their UI here without changing the dashboard shell. */
export const views: PortalView[] = [
  { id: 'workspaces', label: 'Workspaces', group: 'Library', icon: FolderOpen, description: 'Your projects, with a place to come back to.', component: WorkspacesView },
  { id: 'recovery', label: 'Recovery', group: 'Library', icon: ArchiveRestore, description: 'Dated copies of your tabs, ready to review and restore.', component: RecoveryView },
  { id: 'search', label: 'Open tabs', group: 'Browser', icon: Layers, description: 'Find and switch to a tab across your windows.' },
  { id: 'recent', label: 'Recent trail', group: 'Browser', icon: History, description: 'Previously visited tabs, in the order you last used them.' },
  { id: 'duplicates', label: 'Duplicates', group: 'Browser', icon: Copy, description: 'Review extra copies. Keep what you need.', component: DuplicatesView },
  { id: 'closed', label: 'Recently closed', group: 'Browser', icon: RotateCcw, description: 'Review and reopen recent Chrome tabs and windows.', component: ClosedTabsView },
  { id: 'insights', label: 'Activity', group: 'Preferences', icon: Activity, description: 'Optional browsing activity, stored on this device.', component: InsightsView },
  { id: 'shortcuts', label: 'Keyboard shortcuts', group: 'Preferences', icon: Keyboard, description: 'Check your assigned keys and change them in Chrome.', component: ShortcutsView },
  { id: 'settings', label: 'Settings', group: 'Preferences', icon: SlidersHorizontal, description: 'Appearance, activity tracking and your data.', component: SettingsView },
];
