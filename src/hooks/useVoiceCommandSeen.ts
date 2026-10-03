import { useCallback, useEffect, useState } from 'react';
import { getItemAsync, setItemAsync } from '../utils/storage';

const KEY = 'voice_command_used_v1';

export function useVoiceCommandSeen() {
  const [hasUsedOnce, setHasUsedOnce] = useState(false);

  useEffect(() => {
    getItemAsync(KEY).then((v) => { if (v === '1') setHasUsedOnce(true); });
  }, []);

  const markUsed = useCallback(() => {
    setHasUsedOnce(true);
    setItemAsync(KEY, '1');
  }, []);

  return { hasUsedOnce, markUsed };
}
