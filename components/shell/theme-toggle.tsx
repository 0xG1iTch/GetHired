"use client";
import {Moon, Sun} from "lucide-react";

import { useSyncExternalStore } from "react";

function isDark() {
  return document.documentElement.dataset.theme === "night";
}

function setTheme(dark: boolean) {
  document.documentElement.dataset.theme = dark ? "night" : "day";
  try { localStorage.setItem("gh-theme", dark ? "dark" : "day"); }
  catch { /* The current page still changes when storage is disabled. */ }
  window.dispatchEvent(new Event("gh-theme-change"));
}

function subscribe(notify: () => void) {
  window.addEventListener("gh-theme-change", notify);
  return () => window.removeEventListener("gh-theme-change", notify);
}

export function ThemeChoice() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  return (
    <div role="group" aria-label="Color theme" className="inline-flex border">
      {([["Light", Sun], ["Dark", Moon]] as const).map(([name, Icon]) => (
        <button key={name} type="button" aria-pressed={dark === (name === "Dark")}
          onClick={() => setTheme(name === "Dark")}
          className="flex min-h-11 items-center gap-2 px-4 text-sm aria-pressed:bg-foreground aria-pressed:text-background">
          <Icon size={16} aria-hidden="true" />{name}
        </button>
      ))}
    </div>
  );
}

export function ThemeToggle() {
  return <button type="button" className="theme-toggle" onClick={() => setTheme(!isDark())} aria-label="Toggle dark mode" title="Toggle dark mode">
    <Moon size={18} aria-hidden="true"/><Sun size={18} aria-hidden="true"/>
  </button>;
}
