import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { Dropdown } from './Dropdown';

const storageKey = 'native-index-appearance';
const appearances = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
];

function setPageAppearance(value: string) {
  if (value === 'light' || value === 'dark') document.documentElement.dataset.theme = value;
  else delete document.documentElement.dataset.theme;
}

export function Appearance({ showLabel = false }: { showLabel?: boolean } = {}) {
  const [value, setValue] = useState(() => document.documentElement.dataset.theme ?? 'system');
  const Icon = appearances.find((option) => option.value === value)?.icon ?? Monitor;

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== null) return;
      const next = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : 'system';
      setPageAppearance(next);
      setValue(next);
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  return <Dropdown label={showLabel ? 'Theme' : 'Appearance'} className={showLabel ? 'field-trigger' : 'icon-button appearance-trigger'} value={value} options={appearances}
    icon={showLabel ? undefined : <Icon aria-hidden="true" size={20} />}
    onChange={(next) => {
      setPageAppearance(next);
      setValue(next);
      try { localStorage.setItem(storageKey, next); } catch { /* Keep the choice for this page. */ }
    }}
  />;
}
