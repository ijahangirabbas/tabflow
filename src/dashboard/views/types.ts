import type { Settings } from '../../shared/types';
import type { usePortal } from '../components/usePortal';
export interface ViewProps {
  portal: ReturnType<typeof usePortal>;
  settings: Settings;
  busy: boolean;
  confirmClear: boolean;
  setConfirmClear: (value: boolean) => void;
  save: (patch: Partial<Settings>) => void;
  shortcut: (name: string, fallback: string) => string;
  exportData: () => void;
  run: (task: () => Promise<unknown>, success?: string) => Promise<void>;
}
