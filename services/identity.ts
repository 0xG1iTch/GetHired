// Owner: Abderrahmane. STUB on fictional data until A1 (sign-in) and A3 (42 import).
import { connections, projects, viewer } from "@/fixtures/demo";
import type { IdentityService } from "@/lib/contracts";

export const identity: IdentityService = {
  // shortcut: everyone is the demo student, replace in A1 before any real data is stored
  getViewer: async () => viewer,
  listConnections: async () => connections,
  listProjects: async () => projects,
};
