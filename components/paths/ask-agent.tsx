"use client";
import { useConversation } from "@/components/chat/conversation";

/** Opens the agent with a ready question, so nobody has to know what to type. */
export function AskAgent({ question, children, className = "" }: { question: string; children: React.ReactNode; className?: string }) {
  const { chat, guided, setInput } = useConversation();
  return <button type="button" className={className} onClick={() => {
    window.dispatchEvent(new Event("open-agent"));
    if (chat.status === "submitted" || chat.status === "streaming") setInput(question); // it is still answering: keep the question ready
    else void chat.sendMessage({ text: question }, { body: { context: { selected: null, visibleJobIds: [] }, guided } });
  }}>{children}</button>;
}
