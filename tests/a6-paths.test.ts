import { describe, expect, test, vi } from "vitest";
import { z } from "zod";
import rawPaths from "@/fixtures/paths.json";
import { evidence as demoEvidence, viewer } from "@/fixtures/demo";
import { CareerPath, type Evidence } from "@/lib/contracts";
import { evidence } from "@/services/evidence";
import { matching } from "@/services/matching";
import { allowedSkills, careerPaths, suggestPathsFromEvidence } from "@/services/paths";

const makeEvidence = (overrides: Partial<Evidence> & Pick<Evidence, "id" | "skill">): Evidence => ({
  projectId: "proj-1",
  claim: "Built it myself",
  sourceRef: "repo/file.ts",
  status: "confirmed",
  ...overrides,
});

describe("A6 career path catalogue (fixtures/paths.json)", () => {
  test("parses cleanly and covers backend, systems, devops, frontend, and fullstack", () => {
    const parsed = z.array(CareerPath).parse(rawPaths);
    const ids = parsed.map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(["backend", "systems", "devops", "frontend", "fullstack"]));
    expect(allowedSkills.has("http")).toBe(true);
    expect(allowedSkills.has("docker")).toBe(true);
    expect(allowedSkills.has("sql")).toBe(true);
    expect(careerPaths.length).toBeGreaterThanOrEqual(5);
  });
});

describe("A6 suggestPaths (ARCH-34, ARCH-35, ARCH-36)", () => {
  test("ignores proposed and rejected claims and marks backend strong on demo data", () => {
    const results = suggestPathsFromEvidence([
      ...demoEvidence,
      makeEvidence({ id: "ev-rejected", skill: "c", status: "rejected" }),
    ]);

    expect(results).toHaveLength(3);
    expect(results[0].pathId).toBe("backend");
    expect(results[0].label).toBe("strong");
    expect(results[0].evidenceIds).toEqual(["ev-docker", "ev-http"]);
    expect(results[0].clarifyingQuestion).toBeNull();
    expect(results[0].uncertainty).toContain("sql");

    // Proposed SQL evidence and rejected C evidence must never appear.
    const allEvidenceIds = results.flatMap((r) => r.evidenceIds);
    expect(allEvidenceIds).not.toContain("ev-sql");
    expect(allEvidenceIds).not.toContain("ev-rejected");
  });

  test("still returns up to three tentative paths with uncertainty and question when there is no evidence", () => {
    const results = suggestPathsFromEvidence([]);
    expect(results).toHaveLength(3);
    for (const suggestion of results) {
      expect(suggestion.label).toBe("tentative");
      expect(suggestion.evidenceIds).toEqual([]);
      expect(suggestion.uncertainty.length).toBeGreaterThan(0);
      expect(suggestion.clarifyingQuestion).not.toBeNull();
    }
  });

  test("requires at least two confirmed core skills for strong", () => {
    const results = suggestPathsFromEvidence([makeEvidence({ id: "ev-c", skill: "c" })]);
    const systems = results.find((r) => r.pathId === "systems");
    expect(systems).toBeDefined();
    expect(systems?.label).toBe("tentative");
    expect(systems?.clarifyingQuestion).not.toBeNull();
  });

  test("breaks equal fraction ties by expressed interest, then distinct project count", () => {
    // 1/4 core skills on both systems (1 project) and frontend (2 projects).
    const rows = [
      makeEvidence({ id: "ev-c", skill: "c", projectId: "p1" }),
      makeEvidence({ id: "ev-ts", skill: "typescript", projectId: "p2" }),
      makeEvidence({ id: "ev-react", skill: "react", projectId: "p3" }),
    ];

    const byFraction = suggestPathsFromEvidence(rows);
    expect(byFraction[0].pathId).toBe("frontend"); // 2/4 beats 1/4

    // Tie on fraction (1/4 each): interest puts systems ahead of devops.
    const tieRows = [
      makeEvidence({ id: "ev-linux", skill: "linux", projectId: "p1" }),
      makeEvidence({ id: "ev-c", skill: "c", projectId: "p2" }),
    ];
    const interested = suggestPathsFromEvidence(tieRows, { interestedFields: ["systems"] });
    expect(interested[0].pathId).toBe("systems");

    // Equal fraction (1/4), no interest: 2 distinct projects beats 1 distinct project.
    const projectTie = [
      makeEvidence({ id: "ev-c-1", skill: "c", projectId: "p1" }),
      makeEvidence({ id: "ev-c-2", skill: "c", projectId: "p2" }),
      makeEvidence({ id: "ev-linux-1", skill: "linux", projectId: "p3" }),
    ];
    const byProjects = suggestPathsFromEvidence(projectTie);
    expect(byProjects[0].pathId).toBe("systems");
  });

  test("matching.suggestPaths delegates to services/paths.ts", async () => {
    const read = vi.spyOn(evidence, "listEvidence").mockResolvedValueOnce(demoEvidence);
    const results = await matching.suggestPaths(viewer);
    expect(read).toHaveBeenCalledWith(viewer);
    read.mockRestore();
    expect(results).toHaveLength(3);
    expect(results[0].pathId).toBe("backend");
    expect(results[0].label).toBe("strong");
  });
});
