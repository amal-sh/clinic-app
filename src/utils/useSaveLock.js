import { useRef, useState } from 'react';

/**
 * Stops one action from being saved twice. State alone is not enough: a second
 * click can arrive before React has re-rendered the disabled button.
 * lock() returns false if a save is already running.
 */
export const useSaveLock = () => {
  const locked = useRef(false);
  const [saving, setSaving] = useState(false);

  const lock = () => {
    if (locked.current) return false;
    locked.current = true;
    setSaving(true);
    return true;
  };
  const unlock = () => {
    locked.current = false;
    setSaving(false);
  };

  return { saving, lock, unlock };
};
