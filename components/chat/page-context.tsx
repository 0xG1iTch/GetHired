"use client";
import { createContext, useContext, useEffect, useState } from "react";
import type { ChatContext } from "@/lib/contracts";
/** `label` is what the student sees in the chat. It is never sent: the server resolves the IDs itself. */
type PageInfo = ChatContext & { label?: string };
const empty: PageInfo = { selected: null, visibleJobIds: [] };
const ContextStore = createContext<{ context: PageInfo; setContext: (context: PageInfo) => void }>({ context: empty, setContext: () => {} });
export function ChatContextProvider({ children }: { children: React.ReactNode }) {
  const [context, setContext] = useState<PageInfo>(empty);
  return <ContextStore.Provider value={{ context, setContext }}>{children}</ContextStore.Provider>;
}
export const usePageContext = () => useContext(ContextStore).context;
export function PageContext({ selected = null, visibleJobIds, label }: PageInfo) {
  const { setContext } = useContext(ContextStore);
  useEffect(() => { setContext({ selected, visibleJobIds, label }); return () => setContext(empty); }, [selected, visibleJobIds, label, setContext]);
  return null;
}
