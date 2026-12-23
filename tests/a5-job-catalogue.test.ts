import { describe, expect, test } from "vitest";
import rawCatalogue from "@/fixtures/jobs.json";
import { SourcePolicy } from "@/lib/contracts";
import { importCatalogue } from "@/sources/catalogue";
import { canSendToModel, canStoreJob } from "@/sources/policy";

const TODAY = "2026-12-23";

const allowedPolicy = SourcePolicy.parse({
  id: "allowed-source",
  name: "Allowed Morocco source",
  scope: "morocco",
  allow: { retrieve: true, display: true, store: true, rank: true, sendToModel: true },
  permissionRef: "test-ok",
  attribution: "Test source",
  reviewedOn: "2026-12-22",
  retentionDays: 30,
  isFictional: true,
});

const noStorePolicy = SourcePolicy.parse({
  ...allowedPolicy,
  id: "no-store-source",
  allow: { retrieve: true, display: true, store: false, rank: false, sendToModel: false },
});

const baseJob = {
  id: "job-1",
  sourceId: "allowed-source",
  companyId: "atlas-labs",
  title: "Backend intern",
  field: "backend",
  engagement: "internship",
  country: "MA",
  city: "Casablanca",
  remote: "no",
  requiredSkills: ["http"],
  preferredSkills: [],
  tasks: ["http"],
  educationText: null,
  monthlyMad: null,
  startsOn: null,
  postedOn: "2026-12-20",
  expiresOn: "2027-01-31",
  lastCheckedAt: "2026-12-22T12:00:00Z",
  applyUrl: "https://example.com/jobs/job-1",
  isFictional: true,
};

describe("A5 job catalogue import (fixtures/jobs.json)", () => {
  test("imports at least 12 valid fictional Moroccan jobs with zero rejections", () => {
    const result = importCatalogue(rawCatalogue, { today: TODAY });
    expect(result.rejected).toEqual([]);
    expect(result.accepted.length).toBeGreaterThanOrEqual(12);
    expect(result.accepted.every((job) => job.country === "MA")).toBe(true);
    expect(result.accepted.every((job) => job.isFictional)).toBe(true);
  });

  test("deduplicates repeated job IDs idempotently", () => {
    const result = importCatalogue({ sources: [allowedPolicy], jobs: [baseJob, baseJob] }, { today: TODAY });
    expect(result.accepted).toHaveLength(1);
    expect(result.rejected).toEqual([]);
  });
});

describe("A5 source policy and geography gate (SRC-01 to SRC-09, SRC-E6)", () => {
  const policies = new Map([
    [allowedPolicy.id, allowedPolicy],
    [noStorePolicy.id, noStorePolicy],
  ]);

  test("rejects a non-Moroccan job", () => {
    const res = canStoreJob({ ...baseJob, country: "FR" }, policies, { today: TODAY });
    expect(res).toEqual({ ok: false, reason: "non-moroccan", jobId: "job-1" });
  });

  test("rejects a job with unknown country (null)", () => {
    const res = canStoreJob({ ...baseJob, country: null }, policies, { today: TODAY });
    expect(res).toEqual({ ok: false, reason: "unknown-country", jobId: "job-1" });
  });

  test("rejects a wider remote job from the Morocco pool", () => {
    const res = canStoreJob({ ...baseJob, remote: "wider" }, policies, { today: TODAY });
    expect(res).toEqual({ ok: false, reason: "remote-not-morocco-only", jobId: "job-1" });
  });

  test("rejects an expired job", () => {
    const res = canStoreJob({ ...baseJob, expiresOn: "2026-12-22" }, policies, { today: TODAY });
    expect(res).toEqual({ ok: false, reason: "expired", jobId: "job-1" });
  });

  test("rejects a source without store permission", () => {
    const res = canStoreJob({ ...baseJob, sourceId: "no-store-source" }, policies, { today: TODAY });
    expect(res).toEqual({ ok: false, reason: "store-not-allowed", jobId: "job-1" });
    expect(canSendToModel(noStorePolicy)).toBe(false);
    expect(canSendToModel(allowedPolicy)).toBe(true);
  });

  test("rejects a job whose source has no policy (deny by default)", () => {
    const res = canStoreJob({ ...baseJob, sourceId: "unknown-source" }, policies, { today: TODAY });
    expect(res).toEqual({ ok: false, reason: "missing-policy", jobId: "job-1" });
  });
});

test("A5 refuses unsupported skills and unsafe listing protocols", () => {
  const policies = new Map([[allowedPolicy.id, allowedPolicy]]);
  expect(canStoreJob({ ...baseJob, requiredSkills: ["invented-skill"] }, policies, { today: TODAY }).ok).toBe(false);
  expect(canStoreJob({ ...baseJob, applyUrl: "javascript:alert(1)" }, policies, { today: TODAY }).ok).toBe(false);
});
