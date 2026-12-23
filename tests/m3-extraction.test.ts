import { expect, test } from "vitest";
import { verifyProposedSkills } from "@/services/evidence";
test("M3 drops invented files, unknown skills, blank claims and duplicate evidence", () => {
  const good = { skill: "http", claim: "Built HTTP parser", sourceFile: "src/http.c" };
  const result = verifyProposedSkills([good, { ...good, sourceFile: "invented.c" }, { ...good, skill: "invented" }, { ...good, claim: " " }, good], { projectId: "p", knownFiles: new Set(["src/http.c"]) });
  expect(result.droppedCount).toBe(4);
  expect(result.accepted).toHaveLength(1);
  expect(result.accepted[0]).toMatchObject({ status: "proposed", skill: "http", sourceRef: "src/http.c" });
});
