"use client";
import { createContext, useContext, useEffect, useState } from "react";
import type { ChatContext } from "@/lib/contracts";
const empty: ChatContext = { selected: null, visibleJobIds: [] };
const ContextStore = createContext<{ context: ChatContext; setContext: (context: ChatContext) => void }>({ context: empty, setContext: () => {} });
export function ChatContextProvider({ children }: { children: React.ReactNode }) {
  const [context, setContext] = useState<ChatContext>(empty);
  return <ContextStore.Provider value={{ context, setContext }}>{children}</ContextStore.Provider>;
}
export const usePageContext = () => useContext(ContextStore).context;
export function PageContext({ selected = null, visibleJobIds }: ChatContext) {
  const { setContext } = useContext(ContextStore);
  useEffect(() => { setContext({ selected, visibleJobIds }); return () => setContext(empty); }, [selected, visibleJobIds, setContext]);
  return null;
}
