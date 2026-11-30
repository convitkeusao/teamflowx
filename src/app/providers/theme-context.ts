import { createContext, useContext } from "react";

export const ThemeContext = createContext<{ dark: boolean; setDark: (dark: boolean) => void } | null>(null);

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("ThemeProvider is missing.");
  return theme;
}
