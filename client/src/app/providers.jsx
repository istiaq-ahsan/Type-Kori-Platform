import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { BrowserRouter } from "react-router-dom";
import { initializeAuth } from "../features/auth/auth-client";
import { ThemeContext } from "./theme-context";

export function Providers({ children }) {
  const [theme, setTheme] = useState(() => {
    const savedTheme = window.localStorage.getItem("typing-platform-theme");
    return ["midnight-neon", "paper", "terminal", "sakura"].includes(
      savedTheme,
    )
      ? savedTheme
      : "midnight-neon";
  });

  useEffect(() => {
    initializeAuth();
  }, []);

  useEffect(() => {
    if (theme === "midnight-neon") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", theme);
    }
    window.localStorage.setItem("typing-platform-theme", theme);
  }, [theme]);

  return (
    <BrowserRouter>
      <ThemeContext.Provider value={{ theme, setTheme }}>
        {children}
      </ThemeContext.Provider>
    </BrowserRouter>
  );
}

Providers.propTypes = {
  children: PropTypes.node.isRequired,
};
