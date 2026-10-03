import { useCallback, useEffect, useState } from 'react';
import { getItemAsync, setItemAsync } from '../utils/storage';

const KEY = 'voice_command_collapsed_v1';

export function useVoiceCommandCollapsed() {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    getItemAsync(KEY).then((v) => { if (v === '1') setCollapsed(true); });
  }, []);

  const toggle = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      setItemAsync(KEY, next ? '1' : '0');
      return next;
    });
  }, []);

  return { collapsed, toggle };
}
