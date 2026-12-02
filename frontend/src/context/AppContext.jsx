import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import { bootstrap } from "../lib/bootstrap";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [config, setConfig] = useState(bootstrap);
  const [ready, setReady] = useState(Boolean(bootstrap.courses?.length));

  useEffect(() => {
    if (bootstrap.courses?.length) {
      setReady(true);
      return;
    }

    let active = true;
    api
      .config()
      .then((data) => {
        if (!active) return;
        setConfig((current) => ({
          ...current,
          ...data,
          admin: data.admin ?? current.admin,
        }));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const updateAdmin = useCallback((admin) => {
    setConfig((current) => ({
      ...current,
      admin: { ...current.admin, ...admin },
    }));
  }, []);

  const refreshConfig = useCallback(async () => {
    const data = await api.config();
    setConfig((current) => ({
      ...current,
      ...data,
      admin: data.admin ?? current.admin,
    }));
    return data;
  }, []);

  const value = useMemo(
    () => ({ config, ready, updateAdmin, refreshConfig, setConfig }),
    [config, ready, updateAdmin, refreshConfig],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return context;
}
