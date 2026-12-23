// M3 Done when: invented files and unknown skills are dropped by code, and adding a skill by hand works with the model off.
import { describe, expect, test, vi } from "vitest";
import { getSessionClient } from "@/services/identity/client";
import { viewer } from "@/fixtures/demo";
import { addManualEvidence, extractSkillsWithModel, verifyProposedSkills } from "@/services/evidence";

vi.mock("@/services/identity/client", () => ({ getSessionClient: vi.fn() }));
const projectId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const opts = { projectId: "webserv", knownFiles: new Set(["src/server.ts"]) };

describe("M3 verifyProposedSkills (ARCH-34, ARCH-37)", () => {
  test("keeps a known skill cited from a real file, as proposed only", () => {
    const { accepted, droppedCount } = verifyProposedSkills(
      [{ skill: " HTTP ", sourceFile: "src/server.ts", claim: "Wrote the request parser" }],
      opts,
    );
    expect(droppedCount).toBe(0);
    expect(accepted).toMatchObject([{ projectId: "webserv", skill: "http", sourceRef: "src/server.ts", status: "proposed" }]);
  });

  test("drops an invented file, an unknown skill, an empty claim and a duplicate", () => {
    const { accepted, droppedCount } = verifyProposedSkills(
      [
        { skill: "http", sourceFile: "src/made-up.ts", claim: "Parser" },
        { skill: "quantum-computing", sourceFile: "src/server.ts", claim: "Parser" },
        { skill: "http", sourceFile: "src/server.ts", claim: "   " },
        { skill: "http", sourceFile: "src/server.ts", claim: "Parser" },
        { skill: "http", sourceFile: "src/server.ts", claim: "Parser, said twice" },
      ],
      opts,
    );
    expect(accepted).toHaveLength(1);
    expect(droppedCount).toBe(4);
  });
});

describe("M3 with the model off (ARCH-25)", () => {
  test("extraction refuses with model-unavailable", async () => {
    await expect(
      extractSkillsWithModel({ projectId: "webserv", projectName: "Webserv", files: ["src/server.ts"], excerpt: "" }),
    ).rejects.toMatchObject({ code: "model-unavailable" });
  });

  test("adding a skill by hand still works, confirmed by the student", async () => {
    const query = { select: () => query, eq: () => query, maybeSingle: async () => ({ data: { id: projectId }, error: null }) };
    let inserted: Record<string, unknown> = {};
    vi.mocked(getSessionClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: viewer.userId } }, error: null }) },
      from: (table: string) => table === "projects" ? query : {
        insert: (row: Record<string, unknown>) => { inserted = row; return { select: () => ({ single: async () => ({ data: { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", ...inserted }, error: null }) }) }; },
      },
    } as never);
    const row = await addManualEvidence(viewer, { projectId, skill: "Docker", claim: "Wrote the Dockerfile myself" });
    expect(row).toMatchObject({ skill: "docker", status: "confirmed", sourceRef: "student-reported" });
  });

  test("adding an unknown skill by hand is refused", async () => {
    await expect(
      addManualEvidence(viewer, { projectId, skill: "telepathy", claim: "Read minds" }),
    ).rejects.toMatchObject({ code: "invalid" });
  });
});
