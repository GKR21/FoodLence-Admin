import React, { useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  const [dark, set] = useState(
    document.documentElement.dataset.theme === "dark",
  );
  return (
    <button
      type="button"
      className="icon theme"
      aria-label={dark ? "Light mode" : "Dark mode"}
      onClick={() => {
        const theme = dark ? "light" : "dark";
        localStorage.setItem("theme", theme);
        document.documentElement.dataset.theme = theme;
        set(!dark);
      }}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
