import { ChatPanel } from "@/components/chat/chat-panel";
import { AppShell } from "@/components/shell/app-shell";
import { requireViewer } from "./viewer";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireViewer();
  return <AppShell chat={<ChatPanel />}>{children}</AppShell>;
}
