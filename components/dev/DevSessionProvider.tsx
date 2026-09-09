"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type DevSessionContextValue = {
  unlocked: boolean;
  unlock: () => void;
  lock: () => void;
};

const DevSessionContext = createContext<DevSessionContextValue>({
  unlocked: false,
  unlock: () => {},
  lock: () => {},
});

export function DevSessionProvider({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void fetch("/api/dev/session")
      .then(async (response) => {
        if (!response.ok) {
          return { unlocked: false };
        }

        return (await response.json()) as { unlocked?: boolean };
      })
      .then((data) => {
        if (!cancelled && data.unlocked) {
          setUnlocked(true);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const unlock = useCallback(() => {
    setUnlocked(true);
  }, []);

  const lock = useCallback(() => {
    setUnlocked(false);
  }, []);

  const value = useMemo(
    () => ({ unlocked, unlock, lock }),
    [unlocked, unlock, lock],
  );

  return (
    <DevSessionContext.Provider value={value}>
      {children}
    </DevSessionContext.Provider>
  );
}

export function useDevSession() {
  return useContext(DevSessionContext);
}
