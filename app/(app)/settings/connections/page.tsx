import { PageHeader } from "@/components/shell/page-header";
import { identity } from "@/services/identity";
import { requireViewer } from "../../viewer";
import { ConnectedAccounts } from "../../connections/connected-accounts";

export const metadata = { title: "Connected accounts" };

export default async function AccountsPage({ searchParams }: { searchParams: Promise<{ intra?: string }> }) {
  const viewer = await requireViewer();
  const [connections, projects] = await Promise.all([identity.listConnections(viewer), identity.listProjects(viewer)]);
  const { intra } = await searchParams;
  return (
    <>
      <PageHeader title="Connected accounts">Choose which projects to import and refresh your linked accounts.</PageHeader>
      <ConnectedAccounts connections={connections} projects={projects} intra={intra} settings />
    </>
  );
}
