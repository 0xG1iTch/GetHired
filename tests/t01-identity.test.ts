import { describe, expect, test } from "vitest";
import { Evidence, Project } from "@/lib/contracts";
import {
  applyImport,
  createAccount,
  disconnectProvider,
  linkProvider,
  selectImportItems,
  type IdentityStore,
} from "@/services/identity";

// Isolated synthetic records for T01. Every name is invented (PLAN-08, PLAN-15).
const manualProject = Project.parse({
  id: "manual:notes",
  source: "manual",
  name: "Student notes",
  url: null,
});
const manualEvidence = Evidence.parse({
  id: "ev-manual",
  projectId: "manual:notes",
  skill: "sql",
  claim: "Explained SQL joins in my notes",
  sourceRef: "student-reported",
  status: "confirmed",
});

const githubItem = {
  externalId: "webserv",
  name: "Webserv",
  url: "https://github.com/student/webserv",
};
const githubEvidence = {
  id: "ev-http",
  projectId: "github:webserv",
  skill: "http",
  claim: "Wrote the HTTP request parser",
  sourceRef: "github:src/http.c",
};
const fortyTwoItem = { externalId: "minishell", name: "minishell", url: null };
const fortyTwoEvidence = {
  id: "ev-shell",
  projectId: "42:minishell",
  skill: "shell",
  claim: "Wrote the shell parser",
  sourceRef: "42:minishell",
};

function twoAccounts(): IdentityStore {
  return { accounts: [createAccount("user-a"), createAccount("user-b")], links: [] };
}

function linkedAccount(): IdentityStore {
  const github = linkProvider(twoAccounts(), "user-a", {
    provider: "github",
    providerId: "gh-100",
    login: "student-a",
  });
  if (!github.ok) throw new Error("github link failed");
  const intra = linkProvider(github.store, "user-a", {
    provider: "42",
    providerId: "42-200",
    login: "student-a",
  });
  if (!intra.ok) throw new Error("42 link failed");
  return intra.store;
}

function account(store: IdentityStore, userId = "user-a") {
  const found = store.accounts.find((item) => item.userId === userId);
  if (!found) throw new Error("account missing");
  return found;
}

function confirmEvidence(store: IdentityStore, ...ids: string[]): IdentityStore {
  const wanted = new Set(ids);
  return {
    ...store,
    accounts: store.accounts.map((item) =>
      item.userId === "user-a"
        ? {
            ...item,
            evidence: item.evidence.map((row) =>
              wanted.has(row.id) ? { ...row, status: "confirmed" as const } : row,
            ),
          }
        : item,
    ),
  };
}

describe("T01 identity linking and imports", () => {
  test("links both providers to one account and refuses the same identities on another account", () => {
    let store = twoAccounts();
    const github = linkProvider(store, "user-a", {
      provider: "github",
      providerId: "gh-100",
      login: "student-a",
    });
    expect(github.ok).toBe(true);
    if (!github.ok) return;
    store = github.store;

    const intra = linkProvider(store, "user-a", {
      provider: "42",
      providerId: "42-200",
      login: "student-a",
    });
    expect(intra.ok).toBe(true);
    if (!intra.ok) return;
    store = intra.store;

    expect(account(store).connections).toEqual([
      { provider: "github", status: "connected", login: "student-a" },
      { provider: "42", status: "connected", login: "student-a" },
    ]);
    expect(store.links).toHaveLength(2);

    expect(
      linkProvider(store, "user-b", { provider: "github", providerId: "gh-100", login: "student-b" }),
    ).toEqual({ ok: false, reason: "identity_already_linked" });
    expect(
      linkProvider(store, "user-b", { provider: "42", providerId: "42-200", login: "student-b" }),
    ).toEqual({ ok: false, reason: "identity_already_linked" });

    // No merge by login or by any other field: two accounts stay separate.
    expect(store.accounts).toHaveLength(2);
    expect(store.links).toHaveLength(2);
    expect(account(store, "user-b").connections.every((item) => item.status === "not-connected")).toBe(true);

    // Linking the same identity again to the same account is idempotent.
    const again = linkProvider(store, "user-a", {
      provider: "github",
      providerId: "gh-100",
      login: "student-a",
    });
    expect(again.ok).toBe(true);
    if (again.ok) expect(again.store.links).toHaveLength(2);
  });

  test("imports only selected projects for both providers and keeps corrections on retry", () => {
    let store = linkedAccount();
    const available = [
      githubItem,
      { externalId: "inception", name: "Inception", url: "https://github.com/student/inception" },
      { ...githubItem, name: "Duplicate feed row" },
    ];
    const selected = selectImportItems(available, ["webserv"]);
    expect(selected).toEqual([githubItem]);

    const first = applyImport(store, "user-a", {
      provider: "github",
      outcome: "success",
      projects: selected,
      evidence: [githubEvidence],
    });
    expect(first.status).toBe("connected");
    expect(first.importedProjectIds).toEqual(["github:webserv"]);
    store = first.store;

    // Student confirms a claim and adds a manual project; those corrections must survive retry.
    store = confirmEvidence(store, "ev-http");
    store = {
      ...store,
      accounts: store.accounts.map((item) =>
        item.userId === "user-a"
          ? { ...item, projects: [...item.projects, manualProject], evidence: [...item.evidence, manualEvidence] }
          : item,
      ),
    };

    const retry = applyImport(store, "user-a", {
      provider: "github",
      outcome: "success",
      projects: selected,
      evidence: [{ ...githubEvidence, claim: "Changed claim on retry" }],
    });
    store = retry.store;

    let current = account(store);
    expect(current.projects.map((project) => project.id).sort()).toEqual(["github:webserv", "manual:notes"]);
    expect(current.projects.some((project) => project.id === "github:inception")).toBe(false);
    expect(current.evidence.find((row) => row.id === "ev-http")).toMatchObject({
      status: "confirmed",
      claim: "Wrote the HTTP request parser",
    });
    expect(current.evidence.find((row) => row.id === "ev-manual")?.status).toBe("confirmed");
    expect(current.evidence.filter((row) => row.id === "ev-http")).toHaveLength(1);

    // Link 42 into the same profile and import its selected project.
    const intra = applyImport(store, "user-a", {
      provider: "42",
      outcome: "success",
      projects: [fortyTwoItem],
      evidence: [fortyTwoEvidence],
    });
    expect(intra.status).toBe("connected");
    store = intra.store;

    const repeatedIntra = applyImport(store, "user-a", {
      provider: "42",
      outcome: "success",
      projects: [fortyTwoItem],
      evidence: [fortyTwoEvidence],
    });
    store = repeatedIntra.store;

    current = account(store);
    expect(current.projects.map((project) => project.id).sort()).toEqual([
      "42:minishell",
      "github:webserv",
      "manual:notes",
    ]);
    expect(current.evidence.filter((row) => row.id === "ev-shell")).toHaveLength(1);
    expect(current.connections).toEqual([
      { provider: "github", status: "connected", login: "student-a" },
      { provider: "42", status: "connected", login: "student-a" },
    ]);
  });

  test("a failed 42 import keeps GitHub projects and corrections; reconnect updates without duplicates", () => {
    let store = linkedAccount();
    store = applyImport(store, "user-a", {
      provider: "github",
      outcome: "success",
      projects: [githubItem],
      evidence: [githubEvidence],
    }).store;
    store = confirmEvidence(store, "ev-http");
    store = {
      ...store,
      accounts: store.accounts.map((item) =>
        item.userId === "user-a"
          ? { ...item, projects: [...item.projects, manualProject], evidence: [...item.evidence, manualEvidence] }
          : item,
      ),
    };
    const before = account(store);

    const failed = applyImport(store, "user-a", { provider: "42", outcome: "failed" });
    expect(failed.status).toBe("failed");
    store = failed.store;

    const afterFailure = account(store);
    expect(afterFailure.projects).toEqual(before.projects);
    expect(afterFailure.evidence).toEqual(before.evidence);
    expect(afterFailure.connections).toEqual([
      { provider: "github", status: "connected", login: "student-a" },
      { provider: "42", status: "failed", login: "student-a" },
    ]);

    // Reconnect the same 42 identity, then retry the import twice.
    const reconnected = linkProvider(store, "user-a", {
      provider: "42",
      providerId: "42-200",
      login: "student-a",
    });
    expect(reconnected.ok).toBe(true);
    if (!reconnected.ok) return;
    store = reconnected.store;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const imported = applyImport(store, "user-a", {
        provider: "42",
        outcome: "success",
        projects: [fortyTwoItem],
        evidence: [fortyTwoEvidence],
      });
      expect(imported.status).toBe("connected");
      store = imported.store;
    }

    const current = account(store);
    expect(current.projects.map((project) => project.id).sort()).toEqual([
      "42:minishell",
      "github:webserv",
      "manual:notes",
    ]);
    expect(current.evidence.find((row) => row.id === "ev-http")?.status).toBe("confirmed");
    expect(current.evidence.find((row) => row.id === "ev-manual")?.status).toBe("confirmed");
    expect(current.evidence.filter((row) => row.id === "ev-http")).toHaveLength(1);
    expect(current.connections).toEqual([
      { provider: "github", status: "connected", login: "student-a" },
      { provider: "42", status: "connected", login: "student-a" },
    ]);
  });

  test("disconnecting a provider flags only its confirmed evidence and keeps the other source", () => {
    let store = linkedAccount();
    store = applyImport(store, "user-a", {
      provider: "github",
      outcome: "success",
      projects: [githubItem],
      evidence: [githubEvidence],
    }).store;
    store = applyImport(store, "user-a", {
      provider: "42",
      outcome: "success",
      projects: [fortyTwoItem],
      evidence: [fortyTwoEvidence],
    }).store;
    store = confirmEvidence(store, "ev-http", "ev-shell");
    store = {
      ...store,
      accounts: store.accounts.map((item) =>
        item.userId === "user-a"
          ? { ...item, projects: [...item.projects, manualProject], evidence: [...item.evidence, manualEvidence] }
          : item,
      ),
    };

    const { store: next, flaggedEvidenceIds } = disconnectProvider(store, "user-a", "github");
    expect(flaggedEvidenceIds).toEqual(["ev-http"]);

    const current = account(next);
    expect(current.evidence.find((row) => row.id === "ev-http")?.status).toBe("proposed");
    expect(current.evidence.find((row) => row.id === "ev-shell")?.status).toBe("confirmed");
    expect(current.evidence.find((row) => row.id === "ev-manual")?.status).toBe("confirmed");
    expect(current.projects.map((project) => project.id).sort()).toEqual([
      "42:minishell",
      "github:webserv",
      "manual:notes",
    ]);
    expect(current.connections).toEqual([
      { provider: "github", status: "not-connected", login: "student-a" },
      { provider: "42", status: "connected", login: "student-a" },
    ]);

    // The provider identity stays reserved to its account after disconnect.
    expect(
      linkProvider(next, "user-b", { provider: "github", providerId: "gh-100", login: "student-b" }),
    ).toEqual({ ok: false, reason: "identity_already_linked" });
  });

  test("imports never store provider tokens", () => {
    const input = {
      provider: "github" as const,
      outcome: "success" as const,
      projects: [githubItem],
      evidence: [githubEvidence],
      accessToken: "gho_fictional_secret",
    };
    const store = applyImport(linkedAccount(), "user-a", input).store;
    const serialized = JSON.stringify(store);
    expect(serialized).not.toContain("gho_fictional_secret");
    expect(serialized).not.toMatch(/token/i);
  });
});
