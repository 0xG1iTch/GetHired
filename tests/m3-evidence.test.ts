// M3 Done when: invented files and unknown skills are dropped by code, and adding a skill by hand works with the model off.
import { describe, expect, test } from "vitest";
import { viewer } from "@/fixtures/demo";
import { addManualEvidence, extractSkillsWithModel, verifyProposedSkills } from "@/services/evidence";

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
    const row = await addManualEvidence(viewer, { projectId: "webserv", skill: "Docker", claim: "Wrote the Dockerfile myself" });
    expect(row).toMatchObject({ skill: "docker", status: "confirmed", sourceRef: "student-reported" });
  });

  test("adding an unknown skill by hand is refused", async () => {
    await expect(
      addManualEvidence(viewer, { projectId: "webserv", skill: "telepathy", claim: "Read minds" }),
    ).rejects.toMatchObject({ code: "invalid" });
  });
});
