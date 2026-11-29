import { useEffect, useState } from 'react';
import { useSettingsStore } from '../store/settingsStore';

export function useReducedMotionPref(): boolean {
  const userSetting = useSettingsStore((s) => s.reducedMotion);
  const [osPref, setOsPref] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setOsPref(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return userSetting || osPref;
}
