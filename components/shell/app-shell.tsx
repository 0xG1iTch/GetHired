"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MenuIcon, MessageSquareIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { BandNav, MenuNav } from "./nav";
import { Star } from "./star";

const beside = "(min-width: 64rem)"; // Tailwind's lg

export function AppShell({ children, chat }: { children: React.ReactNode; chat: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [chatOpen, setChatOpen] = useState(false);

  // One <dialog>, always mounted: beside the page on desktop, a drawer on tablet, full screen on phone (UX-02).
  // The browser moves focus in, traps it when modal, and gives it back on close (UX-40).
  function openChat() {
    if (window.matchMedia(beside).matches) dialog.current?.show();
    else dialog.current?.showModal();
    setChatOpen(true);
  }

  useEffect(() => {
    const query = window.matchMedia(beside);
    function reopen() {
      if (!dialog.current?.open) return;
      dialog.current.close();
      openChat();
    }
    query.addEventListener("change", reopen);
    return () => query.removeEventListener("change", reopen);
  }, []);

  return (
    <>
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">
        Skip to content
      </a>
      <header className="flex h-14 items-center gap-2 bg-band px-4 text-band-foreground [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-saffron lg:gap-4">
        <Sheet>
          <SheetTrigger className="flex h-11 items-center gap-2 pr-2 lg:hidden">
            <MenuIcon aria-hidden="true" className="size-5" />
            Menu
          </SheetTrigger>
          <SheetContent side="left">
            <SheetHeader>
              <SheetTitle>Menu</SheetTitle>
              <SheetDescription className="sr-only">Go to a section</SheetDescription>
            </SheetHeader>
            <MenuNav />
          </SheetContent>
        </Sheet>
        <Link href="/opportunities" className="mx-auto flex h-11 items-center gap-2 font-heading text-xl font-semibold lg:mx-0">
          <Star className="size-6 text-saffron max-[23rem]:hidden" />
          GetHired
        </Link>
        <BandNav />
        <form action="/auth/sign-out" method="post"><button className="py-3 text-sm whitespace-nowrap underline sm:px-2">Sign out</button></form>
        <button
          type="button"
          aria-expanded={chatOpen}
          aria-controls="assistant"
          onClick={() => (chatOpen ? dialog.current?.close() : openChat())}
          className="flex h-11 items-center gap-2 lg:h-9 lg:rounded-lg lg:border lg:border-band-foreground/60 lg:px-3 lg:hover:bg-band-foreground/10"
        >
          <MessageSquareIcon aria-hidden="true" className="size-5 max-sm:hidden" />
          Assistant
        </button>
      </header>
      <aside aria-label="Demo notice" className="bg-secondary px-4 py-1.5 text-center text-sm text-secondary-foreground">
        Fictional listings and community examples are labelled. Your profile and preferences are private.
      </aside>
      <div className="flex flex-1">
        <main id="content" tabIndex={-1} className="mx-auto w-full max-w-4xl min-w-0 flex-1 px-4 py-8 outline-none sm:px-8 sm:py-10">
          {children}
        </main>
        <dialog
          ref={dialog}
          id="assistant"
          aria-labelledby="assistant-title"
          onClose={() => setChatOpen(dialog.current?.open ?? false)}
          className="m-0 ml-auto h-dvh max-h-none w-full max-w-none flex-col bg-card text-card-foreground backdrop:bg-black/40 open:flex sm:w-96 sm:border-l lg:sticky lg:top-0 lg:shrink-0"
        >
          <div className="flex items-center justify-between border-b px-4 py-2">
            <h2 id="assistant-title" className="text-lg font-semibold">Assistant</h2>
            <Button variant="ghost" size="lg" onClick={() => dialog.current?.close()}>
              <XIcon data-icon="inline-start" />
              Back to page
            </Button>
          </div>
          <div data-chat-scroll className="flex-1 overflow-y-auto p-4">{chat}</div>
        </dialog>
      </div>
    </>
  );
}
