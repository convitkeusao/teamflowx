import { useLayoutEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { ThemeContext } from "./theme-context";

const themeKey = "teamflowx-theme";

function preferredDark() {
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  try {
    const saved = window.localStorage.getItem(themeKey);
    return saved === "dark" || (saved !== "light" && systemDark);
  } catch {
    return systemDark;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [dark, setDark] = useState(preferredDark);
  const path = pathname.toLowerCase().replace(/\/+$/, "");
  const applyDark = dark && path !== "" && path !== "/home";

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", applyDark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", applyDark ? "#0D1117" : "#FFFFFF");
  }, [applyDark]);

  function savePreference(value: boolean) {
    setDark(value);
    try {
      window.localStorage.setItem(themeKey, value ? "dark" : "light");
    } catch {
      // The theme can still be changed for the current tab.
    }
  }

  return <ThemeContext.Provider value={{ dark, setDark: savePreference }}>{children}</ThemeContext.Provider>;
}
