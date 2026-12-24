// Owner: Mohamed. A1 authenticated profile reads; pure A3 import rules below.
import {
  AppError,
  Connection as ConnectionSchema,
  Viewer as ViewerSchema,
  Evidence as EvidenceSchema,
  Project as ProjectSchema,
} from "@/lib/contracts";
import type { Connection, Evidence, IdentityService, Project } from "@/lib/contracts";
import { groupProjects } from "./project-skills";
import { getSessionClient } from "./identity/client";
import { heldSession } from "./identity/held";
import { getServerEnv } from "@/lib/env";
import { databaseFailure, requireIdentitySession } from "./identity/session";

export const identity: IdentityService = {
  getViewer: async () => {
    const env = getServerEnv();
    if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return null;
    const client = await getSessionClient();
    const user = heldSession()?.user ?? (await client.auth.getUser()).data.user;
    if (!user) return null;
    const userId = user.id;
    const [reviewer, intra] = await Promise.all([
      client.from("reviewers").select("user_id").eq("user_id", userId).maybeSingle(),
      client.from("provider_identities").select("id").eq("user_id", userId)
        .eq("provider", "42").eq("status", "connected").maybeSingle(),
    ]);
    databaseFailure(reviewer.error);
    databaseFailure(intra.error);
    return ViewerSchema.parse({ userId, isReviewer: !!reviewer.data, has42: !!intra.data });
  },
  listConnections: async (viewer) => {
    const { client, user } = await requireIdentitySession(viewer);
    const { data, error } = await client.from("provider_identities")
      .select("provider,status,login").eq("user_id", user.id);
    databaseFailure(error);
    const rows = (data ?? []).map((row) => ConnectionSchema.parse(row));
    // Supabase Auth owns the GitHub login; A3 owns the separate 42 link.
    const github = user.identities?.find((item) => item.provider === "github");
    return (["github", "42"] as const).map((provider) => {
      if (provider === "github" && github) return ConnectionSchema.parse({
        provider, status: "connected", login: github.identity_data?.user_name ?? null,
      });
      return rows.find((row) => row.provider === provider)
        ?? { provider, status: "not-connected" as const, login: null };
    });
  },
  listProjects: async (viewer) => {
    const { client, user } = await requireIdentitySession(viewer);
    const { data, error } = await client.from("projects").select("id,source,name,url,same_as")
      .eq("user_id", user.id).order("created_at").order("id");
    databaseFailure(error);
    return groupProjects((data ?? []).map((row) => ({ ...ProjectSchema.parse(row), same_as: row.same_as ?? null }))).projects;
  },
};

// Identity linking and import rules for T01 (ARCH-07 to ARCH-15, ARCH-75).
// Pure functions on fictional state until real GitHub/42 OAuth and Postgres tables exist.
// Provider tokens are never part of these shapes (ARCH-12).

export type ProviderKey = Connection["provider"];

export type ProviderLink = {
  userId: string;
  provider: ProviderKey;
  providerId: string;
  login: string;
};

export type AccountProfile = {
  userId: string;
  connections: Connection[];
  projects: Project[];
  evidence: Evidence[];
};

export type IdentityStore = {
  accounts: AccountProfile[];
  links: ProviderLink[];
};

export type ImportedProject = {
  externalId: string;
  name: string;
  url: string | null;
};

export type ImportedEvidence = {
  id: string;
  projectId: string;
  skill: string;
  claim: string;
  sourceRef: string;
};

export type ImportInput = {
  provider: ProviderKey;
  outcome: "success" | "failed";
  projects?: ImportedProject[];
  evidence?: ImportedEvidence[];
};

export type LinkOutcome =
  | { ok: true; store: IdentityStore; connection: Connection }
  | { ok: false; reason: "account_not_found" | "identity_already_linked" | "provider_already_linked" };

export function createAccount(userId: string): AccountProfile {
  return {
    userId,
    connections: [
      { provider: "github", status: "not-connected", login: null },
      { provider: "42", status: "not-connected", login: null },
    ],
    projects: [],
    evidence: [],
  };
}

function replaceConnection(connections: Connection[], connection: Connection): Connection[] {
  const exists = connections.some((item) => item.provider === connection.provider);
  return exists
    ? connections.map((item) => (item.provider === connection.provider ? connection : item))
    : [...connections, connection];
}

function replaceAccount(store: IdentityStore, userId: string, account: AccountProfile): IdentityStore {
  return {
    accounts: store.accounts.map((item) => (item.userId === userId ? account : item)),
    links: store.links,
  };
}

// ARCH-07, ARCH-08, ARCH-09: one provider identity per (provider, providerId),
// an explicit link for the second provider, and no merge with another account.
export function linkProvider(
  store: IdentityStore,
  userId: string,
  input: { provider: ProviderKey; providerId: string; login: string },
): LinkOutcome {
  const account = store.accounts.find((item) => item.userId === userId);
  if (!account) return { ok: false, reason: "account_not_found" };
  if (!input.providerId.trim() || !input.login.trim()) {
    throw new AppError("invalid", "Provider identity is incomplete");
  }

  const taken = store.links.find(
    (link) => link.provider === input.provider && link.providerId === input.providerId,
  );
  if (taken && taken.userId !== userId) {
    return { ok: false, reason: "identity_already_linked" };
  }

  const connection: Connection = { provider: input.provider, status: "connected", login: input.login };

  if (taken && taken.userId === userId) {
    const nextAccount = { ...account, connections: replaceConnection(account.connections, connection) };
    return { ok: true, store: replaceAccount(store, userId, nextAccount), connection };
  }

  const already = store.links.some(
    (link) => link.userId === userId && link.provider === input.provider,
  );
  if (already) return { ok: false, reason: "provider_already_linked" };

  const link: ProviderLink = {
    userId,
    provider: input.provider,
    providerId: input.providerId,
    login: input.login,
  };
  const nextAccount = { ...account, connections: replaceConnection(account.connections, connection) };
  return {
    ok: true,
    store: {
      accounts: store.accounts.map((item) => (item.userId === userId ? nextAccount : item)),
      links: [...store.links, link],
    },
    connection,
  };
}

// ARCH-15: only selected items are sent to import, and duplicate feed rows are dropped.
export function selectImportItems<T extends { externalId: string }>(
  available: T[],
  selectedExternalIds: string[],
): T[] {
  const selected = new Set(selectedExternalIds);
  const seen = new Set<string>();
  return available.filter((item) => {
    if (!selected.has(item.externalId) || seen.has(item.externalId)) return false;
    seen.add(item.externalId);
    return true;
  });
}

// ARCH-10, ARCH-15, ARCH-75: import one provider at a time. A failure sets that
// connection to "failed" and changes nothing else. A success upserts by stable id,
// so retries add no duplicate projects or evidence.
export function applyImport(
  store: IdentityStore,
  userId: string,
  input: ImportInput,
): { store: IdentityStore; status: Connection["status"]; importedProjectIds: string[] } {
  const account = store.accounts.find((item) => item.userId === userId);
  if (!account) throw new AppError("invalid", "Account not found");

  const link = store.links.find((item) => item.userId === userId && item.provider === input.provider);
  if (!link) throw new AppError("forbidden", "Provider is not linked");

  const current = account.connections.find((item) => item.provider === input.provider);
  if (!current || current.status === "not-connected") throw new AppError("forbidden", "Reconnect the provider before importing.");
  const login = current.login ?? link.login;

  if (input.outcome === "failed") {
    const failedConnection: Connection = { provider: input.provider, status: "failed", login };
    const nextAccount = {
      ...account,
      connections: replaceConnection(account.connections, failedConnection),
    };
    return { store: replaceAccount(store, userId, nextAccount), status: "failed", importedProjectIds: [] };
  }

  const incomingProjects = new Map<string, Project>();
  for (const item of input.projects ?? []) {
    const project = ProjectSchema.parse({
      id: `${input.provider}:${item.externalId}`,
      source: input.provider,
      name: item.name,
      url: item.url,
    });
    incomingProjects.set(project.id, project);
  }

  const projectMap = new Map<string, Project>(account.projects.map((project) => [project.id, project]));
  for (const [id, project] of incomingProjects) projectMap.set(id, project);
  const mergedProjects = [...projectMap.values()];
  const projectIds = new Set(projectMap.keys());

  const nextEvidence = [...account.evidence];
  const evidenceIndex = new Map(nextEvidence.map((row, index) => [row.id, index]));
  for (const raw of input.evidence ?? []) {
    const existing = nextEvidence[evidenceIndex.get(raw.id) ?? -1];
    // Keep a student correction (confirmed or rejected) on retry (ARCH-75).
    if (existing && existing.status !== "proposed") continue;

    const row = EvidenceSchema.parse({ ...raw, status: "proposed" });
    if (!projectIds.has(row.projectId)) {
      throw new AppError("invalid", "Imported evidence references an unknown project");
    }
    if (evidenceIndex.has(row.id)) {
      nextEvidence[evidenceIndex.get(row.id)!] = row;
    } else {
      evidenceIndex.set(row.id, nextEvidence.length);
      nextEvidence.push(row);
    }
  }

  const connected: Connection = { provider: input.provider, status: "connected", login };
  const nextAccount: AccountProfile = {
    ...account,
    connections: replaceConnection(account.connections, connected),
    projects: mergedProjects,
    evidence: nextEvidence,
  };
  return {
    store: replaceAccount(store, userId, nextAccount),
    status: "connected",
    importedProjectIds: [...incomingProjects.keys()],
  };
}

// ARCH-13: disconnecting one provider flags only its confirmed evidence for review.
// The other provider, manual records and the identity reservation stay untouched.
export function disconnectProvider(
  store: IdentityStore,
  userId: string,
  provider: ProviderKey,
): { store: IdentityStore; flaggedEvidenceIds: string[] } {
  const account = store.accounts.find((item) => item.userId === userId);
  if (!account) throw new AppError("invalid", "Account not found");

  const providerProjectIds = new Set(
    account.projects.filter((project) => project.source === provider).map((project) => project.id),
  );
  const flaggedEvidenceIds: string[] = [];
  const evidence = account.evidence.map((row) => {
    if (providerProjectIds.has(row.projectId) && row.status === "confirmed") {
      flaggedEvidenceIds.push(row.id);
      return { ...row, status: "proposed" as const };
    }
    return row;
  });

  const current = account.connections.find((item) => item.provider === provider);
  const disconnected: Connection = { provider, status: "not-connected", login: current?.login ?? null };
  const nextAccount: AccountProfile = {
    ...account,
    connections: replaceConnection(account.connections, disconnected),
    evidence,
  };
  return { store: replaceAccount(store, userId, nextAccount), flaggedEvidenceIds };
}
