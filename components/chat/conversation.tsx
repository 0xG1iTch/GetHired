"use client";

import { createContext, useContext, useState } from "react";
import { Chat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai/ui";

// One in-memory conversation per authenticated layout, shared by home and the role dialog.
function useLocalConversation() {
  const [chat] = useState(() => new Chat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      prepareSendMessagesRequest: ({ messages, body }) => ({
        body: { ...body, messages: messages.filter(m => m.role === "user").slice(-6) },
      }),
    }),
  }));
  const [input, setInput] = useState("");
  const [guided, setGuided] = useState(false);
  return { chat, input, setInput, guided, setGuided };
}

const Conversation = createContext<ReturnType<typeof useLocalConversation> | null>(null);

export function ConversationProvider({ children }: { children: React.ReactNode }) {
  const value = useLocalConversation();
  return <Conversation.Provider value={value}>{children}</Conversation.Provider>;
}

export function useConversation() {
  const value = useContext(Conversation);
  if (!value) throw new Error("Chat needs a ConversationProvider");
  return value;
}
