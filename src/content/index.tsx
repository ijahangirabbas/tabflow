import React, { useEffect, useState, useRef, useCallback } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { TabItem, Settings } from '../shared/types';
import { getDomainFromUrl } from '../shared/storage';
import overlayStyles from './overlay.css?inline';
import { previousTabs, tabAtRank } from '../features/navigation/model';
import { request } from '../shared/client';

interface OverlayControllerProps {
  initialType: 'recent' | 'search';
  onClose: () => void;
}

export const OverlayController: React.FC<OverlayControllerProps> = ({ initialType, onClose }) => {
  const type = initialType;
  const [tabs, setTabs] = useState<TabItem[]>([]);
  const [filteredTabs, setFilteredTabs] = useState<TabItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [number, setNumber] = useState('');
  const [error, setError] = useState('');
  const [settings, setSettings] = useState<Settings | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const handleSelectTab = useCallback((tab: TabItem) => {
    request('switchToTab', { tabId: tab.id }).then(onClose).catch(e => setError(e.message));
  }, [onClose]);

  // Load tabs and settings on mount
  useEffect(() => {
    // 1. Fetch tabs
    request<{ tabs: TabItem[] }>('getRecentTabs').then(response => {
      if (response && response.tabs) {
        const available = initialType === 'recent' ? previousTabs(response.tabs) : response.tabs;
        setTabs(available);
        // Exclude the current tab from the popup/search list, or keep it.
        // Usually, the currently active tab is at response.tabs[0] (or has active time).
        // For recent tabs, it makes sense to show other tabs, and start the highlight on the 2nd tab (index 1).
        // Let's keep all tabs but if type is 'recent', start highlight at index 1 (the last active tab).
        setFilteredTabs(available);
        setSelectedIndex(0);
      }
    }).catch(e => setError(e.message));

    // 2. Fetch settings
    request<{ settings: Settings }>('getSettings').then(response => {
      if (response && response.settings) {
        setSettings(response.settings);
      }
    }).catch(e => setError(e.message));
  }, [initialType]);

  // Focus input automatically when in search mode
  useEffect(() => {
    if (type === 'search' && inputRef.current) {
      inputRef.current.focus();
    }
  }, [type]);

  // Handle fuzzy search filtering
  useEffect(() => {
    if (type === 'recent') {
      setFilteredTabs(tabs);
      return;
    }

    if (!searchQuery) {
      setFilteredTabs(tabs);
      setSelectedIndex(0);
      return;
    }

    const terms = searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
    const results = tabs
      .map((tab) => {
        const title = tab.title.toLowerCase();
        const url = tab.url.toLowerCase();
        const domain = getDomainFromUrl(tab.url).toLowerCase();

        let score = 0;
        let matchedAll = true;

        for (const term of terms) {
          if (title.startsWith(term)) {
            score += 10;
          } else if (domain.startsWith(term)) {
            score += 8;
          } else if (title.includes(term)) {
            score += 5;
          } else if (url.includes(term)) {
            score += 2;
          } else {
            matchedAll = false;
            break;
          }
        }
        return { tab, score, matched: matchedAll };
      })
      .filter((item) => item.matched)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.tab);

    setFilteredTabs(results);
    setSelectedIndex(0);
  }, [searchQuery, tabs, type]);

  // Keyboard navigation & switching
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (e.isComposing) return;
      if (type === 'recent' && /^\d$/.test(e.key) && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setNumber(value => (value + e.key).slice(0, 3));
        setError('');
        return;
      }
      if (type === 'recent' && e.key === 'Backspace') {
        e.preventDefault(); setNumber(value => value.slice(0, -1)); return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'ArrowDown' || (e.ctrlKey && e.key === 'n') || (e.key === 'Tab' && !e.shiftKey)) {
        e.preventDefault();
        setNumber('');
        setSelectedIndex((prev) => (filteredTabs.length > 0 ? (prev + 1) % filteredTabs.length : 0));
        return;
      }

      if (e.key === 'ArrowUp' || (e.ctrlKey && e.key === 'p') || (e.shiftKey && e.key === 'Tab')) {
        e.preventDefault();
        setNumber('');
        setSelectedIndex((prev) =>
          filteredTabs.length > 0 ? (prev - 1 + filteredTabs.length) % filteredTabs.length : 0
        );
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        const selected = number ? tabAtRank(filteredTabs, Number(number)) : filteredTabs[selectedIndex];
        if (selected) handleSelectTab(selected);
        else setError('That number is not in your tab trail. Use Backspace to edit.');
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [filteredTabs, selectedIndex, onClose, number, type, handleSelectTab]);

  // Scroll active item into view
  useEffect(() => {
    const activeEl = listRef.current?.querySelector('.tabflow-item-active');
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  // Fallback icon generator
  const getFallbackChar = (tab: TabItem) => {
    if (tab.title && tab.title !== 'Untitled') {
      return tab.title[0].toUpperCase();
    }
    const domain = getDomainFromUrl(tab.url);
    return domain[0].toUpperCase();
  };

  const getFallbackColor = (char: string) => {
    const colors = [
      '#f43f5e', '#ec4899', '#d946ef', '#a855f7', '#8b5cf6',
      '#6366f1', '#3b82f6', '#0ea5e9', '#06b6d4', '#14b8a6',
      '#10b981', '#22c55e', '#84cc16', '#eab308', '#f97316'
    ];
    const code = char.charCodeAt(0) || 0;
    return colors[code % colors.length];
  };

  // Determine current class theme matching settings
  const themeClass = settings?.theme === 'light' ? 'tabflow-light' : settings?.theme === 'dark' ? 'tabflow-dark' : '';

  return (
    <div className={`tabflow-backdrop ${themeClass}`} onClick={onClose}>
      <div className="tabflow-container" role="dialog" aria-modal="true" aria-label="TabFlow tab switcher" tabIndex={-1} ref={node => { if (node && initialType === 'recent') node.focus(); }} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="tabflow-header">
          <h2 className="tabflow-title">
            {type === 'recent' ? 'Recent Tabs' : 'Search Tabs'}
          </h2>
          <span style={{ fontSize: '11px', opacity: 0.5 }}>
            {filteredTabs.length} open {filteredTabs.length === 1 ? 'tab' : 'tabs'}
          </span>
        </div>

        {type === 'recent' && <div className="tabflow-number-hint">Type a number, then Enter to jump back{number && <strong> · {number}</strong>}</div>}
        {error && <p className="tabflow-number-hint" role="alert">{error}</p>}

        {/* Search Bar for Search Palette */}
        {type === 'search' && (
          <div className="tabflow-search-wrapper">
            <svg className="tabflow-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              ref={inputRef}
              className="tabflow-input"
              type="text"
              placeholder="Search tabs by title or domain..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        )}

        {/* Tab List */}
        <ul className="tabflow-list" ref={listRef}>
          {filteredTabs.length === 0 ? (
            <div className="tabflow-empty">No tabs matched your search</div>
          ) : (
            filteredTabs.map((tab, idx) => {
              const isActive = idx === selectedIndex;
              const char = getFallbackChar(tab);
              const color = getFallbackColor(char);
              const domain = getDomainFromUrl(tab.url);

              return (
                <li
                  key={tab.id}
                  className={`tabflow-item ${isActive ? 'tabflow-item-active' : ''}`}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => handleSelectTab(tab)}
                >
                  <div className="tabflow-favicon">
                    {tab.favIconUrl && !tab.favIconUrl.startsWith('chrome') ? (
                      <img
                        src={tab.favIconUrl}
                        alt=""
                        onError={(e) => {
                          // If image fails to load, clear favicon to trigger fallback
                          e.currentTarget.style.display = 'none';
                          const fallbackSpan = e.currentTarget.parentElement?.querySelector('.tabflow-favicon-fallback') as HTMLElement;
                          if (fallbackSpan) fallbackSpan.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <span
                      className="tabflow-favicon-fallback"
                      style={{
                        backgroundColor: color,
                        display: tab.favIconUrl && !tab.favIconUrl.startsWith('chrome') ? 'none' : 'flex'
                      }}
                    >
                      {char}
                    </span>
                  </div>

                  <div className="tabflow-details">
                    <span className="tabflow-tab-title">{tab.title}</span>
                    <span className="tabflow-domain">{domain}</span>
                  </div>
                  {type === 'recent' && <span className="tabflow-key">{idx + 1}</span>}

                  {tab.lastActiveTime > 0 && type === 'recent' && (
                    <span className="tabflow-meta">Active</span>
                  )}
                </li>
              );
            })
          )}
        </ul>

        {/* Footer */}
        <div className="tabflow-footer">
          <div className="tabflow-keys">
            <span>
              <span className="tabflow-key">↑↓</span> Navigate
            </span>
            <span>
              <span className="tabflow-key">↵</span> Select
            </span>
            <span>
              <span className="tabflow-key">Esc</span> Close
            </span>
          </div>
          <div>TabFlow Extension</div>
        </div>
      </div>
    </div>
  );
};

// Singleton overlay mount controls
let overlayRoot: Root | null = null;
let containerDiv: HTMLDivElement | null = null;
let previousFocus: HTMLElement | null = null;

function mountOverlay(type: 'recent' | 'search') {
  // If overlay is already open, close it first
  if (containerDiv) {
    unmountOverlay();
    return;
  }

  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  containerDiv = document.createElement('div');
  containerDiv.id = 'tabflow-overlay-root';
  // Standard CSS resets inside shadow root to make it robust
  containerDiv.style.position = 'fixed';
  containerDiv.style.top = '0';
  containerDiv.style.left = '0';
  containerDiv.style.width = '100vw';
  containerDiv.style.height = '100vh';
  containerDiv.style.zIndex = '2147483647';
  (document.body || document.documentElement).appendChild(containerDiv);

  const shadowRoot = containerDiv.attachShadow({ mode: 'open' });

  // Constructed styles avoid waiting on a host page's stylesheet/network policy.
  const stylesheet = new CSSStyleSheet();
  stylesheet.replaceSync(overlayStyles);
  shadowRoot.adoptedStyleSheets = [stylesheet];

  const wrapper = document.createElement('div');
  shadowRoot.appendChild(wrapper);

  overlayRoot = createRoot(wrapper);
  overlayRoot.render(
    <React.StrictMode>
      <OverlayController initialType={type} onClose={unmountOverlay} />
    </React.StrictMode>
  );
}

function unmountOverlay() {
  if (overlayRoot) {
    overlayRoot.unmount();
    overlayRoot = null;
  }
  if (containerDiv) {
    containerDiv.remove();
    containerDiv = null;
  }
  previousFocus?.focus();
  previousFocus = null;
}

// Re-injection after an extension reload must dispose the previous controller.
const contentScope = globalThis as typeof globalThis & { __tabflowDispose?: () => void };
try { contentScope.__tabflowDispose?.(); } catch { document.getElementById('tabflow-overlay-root')?.remove(); }
document.getElementById('tabflow-overlay-root')?.remove();
const listener = (message: { action?: string }, sender: chrome.runtime.MessageSender, respond: (response: unknown) => void) => {
  if (sender.id !== chrome.runtime.id) return false;
  if (message?.action !== 'toggleRecentTabs' && message?.action !== 'toggleSearchPalette') return false;
  try {
    mountOverlay(message.action === 'toggleRecentTabs' ? 'recent' : 'search');
    respond({ ok: true });
  } catch (error) { respond({ ok: false, error: error instanceof Error ? error.message : 'Overlay failed' }); }
  return false;
};
chrome.runtime.onMessage.addListener(listener);
contentScope.__tabflowDispose = () => {
  unmountOverlay();
  try { chrome.runtime.onMessage.removeListener(listener); } catch { /* Old extension context may be invalidated. */ }
};
