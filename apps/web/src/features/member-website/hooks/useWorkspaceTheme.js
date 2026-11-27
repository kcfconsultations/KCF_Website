import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "kcf_workspace_theme";
const THEME_CHANGE_EVENT = "kcf-theme-change";

export function getInitialTheme() {
  if (typeof window === "undefined") return "light";
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return "light";
}

export default function useWorkspaceTheme() {
  const [theme, setThemeState] = useState(getInitialTheme);

  const setTheme = useCallback((newTheme) => {
    const validTheme = newTheme === "dark" ? "dark" : "light";
    setThemeState(validTheme);
    try {
      localStorage.setItem(STORAGE_KEY, validTheme);
      window.dispatchEvent(
        new CustomEvent(THEME_CHANGE_EVENT, { detail: validTheme })
      );
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  useEffect(() => {
    function handleStorage(e) {
      if (
        e.key === STORAGE_KEY &&
        (e.newValue === "dark" || e.newValue === "light")
      ) {
        setThemeState(e.newValue);
      }
    }
    function handleCustom(e) {
      if (e.detail === "dark" || e.detail === "light") {
        setThemeState(e.detail);
      }
    }
    window.addEventListener("storage", handleStorage);
    window.addEventListener(THEME_CHANGE_EVENT, handleCustom);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(THEME_CHANGE_EVENT, handleCustom);
    };
  }, []);

  return { theme, isDark: theme === "dark", setTheme, toggleTheme };
}
