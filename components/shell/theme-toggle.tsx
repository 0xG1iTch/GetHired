"use client";
import {Moon, Sun} from "lucide-react";

export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const night = root.dataset.theme !== "night";
    root.dataset.theme = night ? "night" : "day";
    try { localStorage.setItem("gh-theme", night ? "dark" : "day"); }
    catch { /* The current page still changes when storage is disabled. */ }
  }
  return <button type="button" className="theme-toggle" onClick={toggle} aria-label="Toggle dark mode" title="Toggle dark mode">
    <Moon size={18} aria-hidden="true"/><Sun size={18} aria-hidden="true"/>
  </button>;
}
