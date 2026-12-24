import { Connection } from "@/components/network/connection";
import { ConversationProvider } from "@/components/chat/conversation";
import { ChatContextProvider } from "@/components/chat/page-context";
import { ChatPanel } from "@/components/chat/chat-panel";
import { AppShell } from "@/components/shell/app-shell";
import { listCompaniesToReview } from "@/services/companies";
import { listOffersToReview } from "@/services/offers";
import { listEventsToReview } from "@/services/events";
import { listStoriesToReview } from "@/services/stories";
import { readSettings } from "@/services/settings";
import { UsageBeacon } from "@/components/shell/usage-beacon";
import { requireViewer } from "./viewer";

// Private pages must stay dynamic even when the build has no authentication credentials.
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const viewer = await requireViewer();
  // The count is a hint in the menu: if it can't load, the app still opens.
  const waiting = viewer.isReviewer ? (await Promise.all([listStoriesToReview(viewer), listCompaniesToReview(viewer), listOffersToReview(viewer), listEventsToReview(viewer)]).catch(() => [])).flat().length : 0;
  const { notice } = await readSettings(viewer);
  return <ConversationProvider key={viewer.userId}><Connection key={viewer.userId} owner={viewer.userId}/><ChatContextProvider><AppShell reviewer={viewer.isReviewer} waiting={waiting} chat={<ChatPanel />}><UsageBeacon />{notice && <p role="status" className="note !mt-0 mb-6 border-solid">{notice}</p>}{children}</AppShell></ChatContextProvider></ConversationProvider>;
}
