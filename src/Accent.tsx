import { useEffect, useState } from 'react';
import { Dropdown } from './Dropdown';
import appAccents from './data/app-accents.json';

const accentKey = 'native-index-accent';
const options = [
  { value: 'adaptive', label: 'Follow app' },
  { value: 'lilac', label: 'Lilac' },
  { value: 'sage', label: 'Sage' },
  { value: 'sky', label: 'Sky' },
  { value: 'clay', label: 'Clay' },
];
const appPalettes: Readonly<Record<string, string>> = appAccents;

function readAccent() {
  try {
    const stored = localStorage.getItem(accentKey);
    return options.find(({ value }) => value === stored)?.value ?? 'adaptive';
  } catch { return 'adaptive'; }
}

export function useReferenceAccent(appId?: string) {
  useEffect(() => {
    const sync = () => {
      const preference = readAccent();
      document.documentElement.dataset.accent = preference === 'adaptive' ? appPalettes[appId ?? ''] ?? 'lilac' : preference;
    };
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [appId]);
}

export function AccentSetting() {
  const [value, setValue] = useState(readAccent);
  return <Dropdown label="Accent color" className="field-trigger" value={value} options={options} onChange={(next) => {
    setValue(next);
    document.documentElement.dataset.accent = next === 'adaptive' ? 'lilac' : next;
    try { localStorage.setItem(accentKey, next); } catch { /* Keep the choice for this page. */ }
  }} />;
}
