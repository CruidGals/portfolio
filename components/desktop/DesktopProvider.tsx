"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { useDevSession } from "@/components/dev/DevSessionProvider";
import {
  appIdFromHref,
  appIdFromPathname,
  getWorkspaceApp,
  isAppId,
  type AppId,
} from "@/lib/workspace";

const STORAGE_KEY = "portfolio.desktop.v1";

export type WindowPosition = {
  x: number;
  y: number;
};

export type OpenWindowState = {
  id: AppId;
  position: WindowPosition;
};

type DesktopState = {
  windows: Record<string, OpenWindowState>;
  order: AppId[];
  hydrated: boolean;
};

type DesktopAction =
  | { type: "hydrate"; state: DesktopState }
  | { type: "open"; id: AppId; position: WindowPosition }
  | { type: "focus"; id: AppId }
  | { type: "close"; id: AppId }
  | { type: "closeAll" }
  | { type: "move"; id: AppId; position: WindowPosition };

type OpenOptions = {
  history?: "push" | "replace" | "none";
};

type DesktopStateValue = {
  windows: Record<string, OpenWindowState>;
  order: AppId[];
  hydrated: boolean;
};

type DesktopActionsValue = {
  openWindow: (id: AppId, options?: OpenOptions) => void;
  openByHref: (href: string, options?: OpenOptions) => void;
  focusWindow: (id: AppId) => void;
  closeWindow: (id: AppId) => void;
  closeAllWindows: () => void;
  moveWindow: (id: AppId, position: WindowPosition) => void;
};

type DesktopContextValue = DesktopStateValue & DesktopActionsValue;

const DesktopStateContext = createContext<DesktopStateValue | null>(null);
const DesktopActionsContext = createContext<DesktopActionsValue | null>(null);

function bringToFront(order: AppId[], id: AppId) {
  if (order.at(-1) === id) return order;
  return [...order.filter((candidate) => candidate !== id), id];
}

function reducer(state: DesktopState, action: DesktopAction): DesktopState {
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "open": {
      if (state.windows[action.id]) {
        const order = bringToFront(state.order, action.id);
        return order === state.order ? state : { ...state, order };
      }

      return {
        ...state,
        windows: {
          ...state.windows,
          [action.id]: { id: action.id, position: action.position },
        },
        order: [...state.order, action.id],
      };
    }
    case "focus": {
      if (!state.windows[action.id]) return state;
      const order = bringToFront(state.order, action.id);
      return order === state.order ? state : { ...state, order };
    }
    case "close": {
      if (!state.windows[action.id]) return state;
      const windows = { ...state.windows };
      delete windows[action.id];
      return {
        ...state,
        windows,
        order: state.order.filter((candidate) => candidate !== action.id),
      };
    }
    case "closeAll":
      return state.order.length === 0
        ? state
        : { ...state, windows: {}, order: [] };
    case "move": {
      const current = state.windows[action.id];
      if (!current) return state;
      if (
        current.position.x === action.position.x &&
        current.position.y === action.position.y
      ) {
        return state;
      }
      return {
        ...state,
        windows: {
          ...state.windows,
          [action.id]: { ...current, position: action.position },
        },
      };
    }
  }
}

function initialState(pathname: string): DesktopState {
  const id = appIdFromPathname(pathname);
  if (!id) return { windows: {}, order: [], hydrated: false };

  const position = { x: 160, y: 56 };
  return {
    windows: { [id]: { id, position } },
    order: [id],
    hydrated: false,
  };
}

function defaultPosition(id: AppId, openCount: number): WindowPosition {
  const app = getWorkspaceApp(id);
  const step = (openCount % 6) * 28;

  if (typeof window === "undefined" || !app) {
    return { x: 160 + step, y: 56 + step };
  }

  const width = Math.min(app.width, Math.max(320, window.innerWidth - 32));
  const height = Math.min(app.height, Math.max(320, window.innerHeight - 32));
  return {
    x: Math.max(16, (window.innerWidth - width) / 2 + step - 70),
    y: Math.max(16, (window.innerHeight - height) / 2 + step - 40),
  };
}

function restoredState(pathname: string): DesktopState {
  let parsed: unknown;

  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    parsed = stored ? JSON.parse(stored) : null;
  } catch {
    parsed = null;
  }

  const windows: Record<string, OpenWindowState> = {};
  const order: AppId[] = [];

  if (parsed && typeof parsed === "object") {
    const candidate = parsed as {
      version?: unknown;
      windows?: unknown;
      order?: unknown;
    };

    if (
      candidate.version === 1 &&
      candidate.windows &&
      typeof candidate.windows === "object" &&
      Array.isArray(candidate.order)
    ) {
      for (const value of candidate.order) {
        if (!isAppId(value) || order.includes(value)) continue;
        const saved = (candidate.windows as Record<string, unknown>)[value];
        if (!saved || typeof saved !== "object") continue;
        const position = (saved as { position?: unknown }).position;
        if (!position || typeof position !== "object") continue;
        const { x, y } = position as { x?: unknown; y?: unknown };
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        windows[value] = {
          id: value,
          position: { x: Number(x), y: Number(y) },
        };
        order.push(value);
      }
    }
  }

  const routeId = appIdFromPathname(pathname);
  if (routeId) {
    if (!windows[routeId]) {
      windows[routeId] = {
        id: routeId,
        position: defaultPosition(routeId, order.length),
      };
    }
    const focusedOrder = bringToFront(order, routeId);
    return { windows, order: focusedOrder, hydrated: true };
  }

  return { windows, order, hydrated: true };
}

function replaceUrl(href: string) {
  if (window.location.pathname + window.location.hash === href) return;
  window.history.replaceState(null, "", href);
}

export function DesktopProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status: devStatus } = useDevSession();
  const [state, dispatch] = useReducer(reducer, pathname, initialState);
  const stateRef = useRef(state);
  const hydratedRef = useRef(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    dispatch({ type: "hydrate", state: restoredState(pathname) });
  }, [pathname]);

  useEffect(() => {
    if (!state.hydrated) return;
    const id = appIdFromPathname(pathname);
    if (!id) return;

    if (id === "dev" && devStatus !== "unlocked") {
      if (devStatus === "locked") {
        dispatch({
          type: "open",
          id: "not-found",
          position: defaultPosition(
            "not-found",
            stateRef.current.order.length,
          ),
        });
      }
      return;
    }

    dispatch({
      type: "open",
      id,
      position: defaultPosition(id, stateRef.current.order.length),
    });
  }, [devStatus, pathname, state.hydrated]);

  useEffect(() => {
    if (!state.hydrated || devStatus === "loading") return;

    if (devStatus === "locked" && state.windows.dev) {
      dispatch({ type: "close", id: "dev" });
      if (state.order.at(-1) === "dev") {
        const nextId = state.order.filter((id) => id !== "dev").at(-1);
        const nextHref = nextId
          ? getWorkspaceApp(nextId)?.href
          : "/desktop";
        replaceUrl(nextHref ?? "/desktop");
      }
      return;
    }

    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          windows: state.windows,
          order: state.order,
        }),
      );
    } catch {
      // Storage can be unavailable in private or restricted browser contexts.
    }
  }, [devStatus, state.hydrated, state.order, state.windows]);

  const openWindow = useCallback(
    (id: AppId, options: OpenOptions = {}) => {
      const app = getWorkspaceApp(id);
      if (!app) return;

      const current = stateRef.current;
      const alreadyOpen = Boolean(current.windows[id]);
      dispatch({
        type: "open",
        id,
        position: defaultPosition(id, current.order.length),
      });

      const history = options.history ?? (alreadyOpen ? "replace" : "push");
      if (history === "push" && window.location.pathname !== app.href) {
        router.push(app.href, { scroll: false });
      } else if (history === "replace") {
        replaceUrl(app.href);
      }
    },
    [router],
  );

  const openByHref = useCallback(
    (href: string, options?: OpenOptions) => {
      const id = appIdFromHref(href);
      if (!id) return;
      openWindow(id, options);

      if (href.includes("#")) {
        window.setTimeout(() => {
          replaceUrl(href);
          document
            .getElementById(href.slice(href.indexOf("#") + 1))
            ?.scrollIntoView({ block: "start" });
        }, 0);
      }
    },
    [openWindow],
  );

  const focusWindow = useCallback((id: AppId) => {
    const current = stateRef.current;
    if (!current.windows[id]) return;
    dispatch({ type: "focus", id });
    const href = getWorkspaceApp(id)?.href;
    if (href) replaceUrl(href);
  }, []);

  const closeWindow = useCallback((id: AppId) => {
    const current = stateRef.current;
    if (!current.windows[id]) return;
    const wasFocused = current.order.at(-1) === id;
    const remaining = current.order.filter((candidate) => candidate !== id);
    dispatch({ type: "close", id });

    if (wasFocused) {
      const nextId = remaining.at(-1);
      replaceUrl(
        (nextId ? getWorkspaceApp(nextId)?.href : null) ?? "/desktop",
      );
    }
  }, []);

  const closeAllWindows = useCallback(() => {
    dispatch({ type: "closeAll" });
    replaceUrl("/desktop");
  }, []);

  const moveWindow = useCallback(
    (id: AppId, position: WindowPosition) => {
      dispatch({ type: "move", id, position });
    },
    [],
  );

  const stateValue = useMemo<DesktopStateValue>(
    () => ({
      windows: state.windows,
      order: state.order,
      hydrated: state.hydrated,
    }),
    [state.hydrated, state.order, state.windows],
  );

  const actionsValue = useMemo<DesktopActionsValue>(
    () => ({
      openWindow,
      openByHref,
      focusWindow,
      closeWindow,
      closeAllWindows,
      moveWindow,
    }),
    [closeAllWindows, closeWindow, focusWindow, moveWindow, openByHref, openWindow],
  );

  return (
    <DesktopActionsContext.Provider value={actionsValue}>
      <DesktopStateContext.Provider value={stateValue}>
        {children}
      </DesktopStateContext.Provider>
    </DesktopActionsContext.Provider>
  );
}

export function useDesktopState() {
  const value = useContext(DesktopStateContext);
  if (!value) {
    throw new Error("useDesktopState must be used within DesktopProvider");
  }
  return value;
}

export function useDesktopActions() {
  const value = useContext(DesktopActionsContext);
  if (!value) {
    throw new Error("useDesktopActions must be used within DesktopProvider");
  }
  return value;
}

export function useDesktop(): DesktopContextValue {
  return { ...useDesktopState(), ...useDesktopActions() };
}
