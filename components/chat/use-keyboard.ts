"use client";
import { useEffect, useState } from "react";

const KEYBOARD = 150; // px. The address bar hides about 60, the smallest phone keyboard takes over 200.

/** Marks <html> while a phone keyboard is open, with the height that is really left. An iPhone keeps the page at full height behind its keyboard, so CSS alone can't know (UX-110). */
export function useKeyboard() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const view = window.visualViewport, root = document.documentElement;
    if (!view || !window.matchMedia("(pointer:coarse)").matches) return;
    let width = 0, full = 0;
    const read = () => {
      if (view.scale > 1.05) return; // zoomed in, not typing
      if (Math.round(view.width) !== width) { width = Math.round(view.width); full = 0; }
      full = Math.max(full, view.height);
      const typing = !!document.activeElement?.matches("input,textarea") && full - view.height > KEYBOARD;
      root.toggleAttribute("data-keyboard", typing);
      root.style.setProperty("--screen", `${view.height}px`);
      root.style.setProperty("--screen-top", `${view.offsetTop}px`);
      setOpen(typing);
    };
    read();
    view.addEventListener("resize", read); view.addEventListener("scroll", read);
    return () => { view.removeEventListener("resize", read); view.removeEventListener("scroll", read); root.removeAttribute("data-keyboard"); };
  }, []);
  return open;
}
