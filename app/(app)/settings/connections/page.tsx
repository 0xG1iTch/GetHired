import { PageHeader } from "@/components/shell/page-header";
import { identity } from "@/services/identity";
import { requireViewer } from "../../viewer";
import { ConnectedAccounts } from "../../connections/connected-accounts";

export const metadata = { title: "Connected accounts" };
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;

export default async function AccountsPage({ searchParams }: { searchParams: Promise<{ intra?: string }> }) {
  const viewer = await requireViewer();
  const [connections, projects] = await Promise.all([identity.listConnections(viewer), identity.listProjects(viewer)]);
  const { intra } = await searchParams;
  return (
    <>
      <PageHeader title="Connected accounts">Your projects prove your skills. Each skill you confirm raises your score for the roles that need it.</PageHeader>
      <ConnectedAccounts connections={connections} projects={projects} intra={intra} settings />
    </>
  );
}
