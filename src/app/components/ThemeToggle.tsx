"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "../../../components/ui/button";

export default function ThemeToggle() {
  function toggleTheme() {
    // The shadcn light/dark colors are already defined in globals.css.
    const isDark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("tokenlens-theme", isDark ? "dark" : "light");
    } catch {
      // The toggle still works if browser storage is unavailable.
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={toggleTheme}
      aria-label="Toggle light and dark mode"
      className="gap-2"
    >
      <Moon className="dark:hidden" aria-hidden="true" />
      <Sun className="hidden dark:block" aria-hidden="true" />
    </Button>
  );
}
