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
  status: "loading" | "locked" | "unlocked";
  unlock: () => void;
  lock: () => void;
};

const DevSessionContext = createContext<DevSessionContextValue>({
  unlocked: false,
  status: "loading",
  unlock: () => {},
  lock: () => {},
});

export function DevSessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<DevSessionContextValue["status"]>(
    "loading",
  );
  const unlocked = status === "unlocked";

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
        if (!cancelled) {
          setStatus(data.unlocked ? "unlocked" : "locked");
        }
      })
      .catch(() => {
        if (!cancelled) setStatus("locked");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const unlock = useCallback(() => {
    setStatus("unlocked");
  }, []);

  const lock = useCallback(() => {
    setStatus("locked");
  }, []);

  const value = useMemo(
    () => ({ unlocked, status, unlock, lock }),
    [unlocked, status, unlock, lock],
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
