export interface TabItem {
  id: number;
  windowId: number;
  title: string;
  url: string;
  favIconUrl: string;
  lastActiveTime: number; // timestamp
  active?: boolean;
  activeInWindow?: boolean;
  pinned?: boolean;
  audible?: boolean;
  visited?: boolean;
}

export interface Settings {
  maxHistorySize: number;
  retentionDays: number;
  analyticsEnabled: boolean;
  theme: 'system' | 'light' | 'dark';
}

export interface DailyStats {
  switches: number;
  focusedTime: number; // in milliseconds
  openedCount: number;
  closedCount: number;
  peakTabs: number;
  uniqueDomainsCount: number;
}

export interface DailyHistory {
  [date: string]: DailyStats;
}

export interface TabAnalytic {
  url: string;
  title: string;
  favIconUrl: string;
  duration: number; // in milliseconds
  switches: number;
}

export interface DomainAnalytic {
  domain: string;
  duration: number; // in milliseconds
}

export interface SwitchPair {
  pair: string; // "domain1 <-> domain2"
  count: number;
  domainA: string;
  domainB: string;
}

export interface TimelineEvent {
  timestamp: number;
  fromDomain: string;
  fromTitle: string;
  toDomain: string;
  toTitle: string;
  toFavIconUrl?: string;
}

export interface StorageData {
  mru: number[]; // Array of tab IDs
  settings: Settings;
  dailyHistory: DailyHistory;
  tabsAnalytics: { [url: string]: TabAnalytic };
  domainsAnalytics: { [domain: string]: DomainAnalytic };
  switchPairs: { [pair: string]: SwitchPair };
  timeline: TimelineEvent[];
  lastActiveTabId?: number;
  sessionStartTime?: number;
  analyticsDays?: Record<string, { tabs: Record<string, TabAnalytic>; domains: Record<string, DomainAnalytic> }>;
}

export const DEFAULT_SETTINGS: Settings = {
  maxHistorySize: 50,
  retentionDays: 30,
  analyticsEnabled: false,
  theme: 'system',
};
