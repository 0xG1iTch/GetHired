import { ConversationProvider } from "@/components/chat/conversation";
import { ChatContextProvider } from "@/components/chat/page-context";
import { ChatPanel } from "@/components/chat/chat-panel";
import { AppShell } from "@/components/shell/app-shell";
import { requireViewer } from "./viewer";

// Private pages must stay dynamic even when the build has no authentication credentials.
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const viewer = await requireViewer();
  return <ConversationProvider key={viewer.userId}><ChatContextProvider><AppShell reviewer={viewer.isReviewer} chat={<ChatPanel />}>{children}</AppShell></ChatContextProvider></ConversationProvider>;
}
