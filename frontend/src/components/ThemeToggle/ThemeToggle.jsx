import { useEffect, useState } from 'react';
import styles from './ThemeToggle.module.css';

const KEY = 'olap-theme-v15';

export function getTheme() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* storage blocked */ }
  return 'light';
}

export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem(KEY, theme); } catch { /* ignore */ }
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(getTheme);

  useEffect(() => { applyTheme(theme); }, [theme]);

  const light = theme === 'light';
  return (
    <button
      type="button"
      className={styles.btn}
      onClick={() => setTheme(light ? 'dark' : 'light')}
      aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'}
      title={light ? 'Dark mode' : 'Light mode'}
    >
      <i className={light ? 'fa-solid fa-moon' : 'fa-solid fa-sun'} />
    </button>
  );
}