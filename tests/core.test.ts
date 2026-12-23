import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { evaluateEligibility } from "../src/lib/eligibility.ts";
import {
  isValidHttpUrl,
  parseBoundedNumber,
  parseStringList,
} from "../src/lib/validation.ts";

describe("evaluateEligibility", () => {
  const baseStudent = {
    department: "CSE",
    batchYear: 2026,
    cgpa: 8.5,
    activeBacklogs: 0,
    placementStatus: "unplaced" as const,
  };

  const baseDrive = {
    status: "open" as const,
    applicationDeadline: new Date("2027-01-15T23:59:59Z"),
    eligibility: {
      minCgpa: 7.5,
      maxBacklogs: 0,
      allowedDepartments: ["CSE", "IT"],
      batchYear: 2026,
    },
  };

  const now = new Date("2026-12-22T00:00:00Z");

  it("marks matching student as eligible", () => {
    const res = evaluateEligibility(baseStudent, baseDrive, now);
    assert.equal(res.eligible, true);
    assert.deepEqual(res.reasons, []);
  });

  it("rejects student with CGPA below minimum", () => {
    const res = evaluateEligibility(
      { ...baseStudent, cgpa: 6.9 },
      baseDrive,
      now
    );
    assert.equal(res.eligible, false);
    assert.equal(res.reasons.length, 1);
  });

  it("rejects student outside allowed departments", () => {
    const res = evaluateEligibility(
      { ...baseStudent, department: "MECH" },
      baseDrive,
      now
    );
    assert.equal(res.eligible, false);
  });

  it("allows any department when allowedDepartments is empty", () => {
    const res = evaluateEligibility(
      { ...baseStudent, department: "MECH" },
      {
        ...baseDrive,
        eligibility: { ...baseDrive.eligibility, allowedDepartments: [] },
      },
      now
    );
    assert.equal(res.eligible, true);
  });

  it("rejects opted-out student and expired deadlines", () => {
    const res = evaluateEligibility(
      { ...baseStudent, placementStatus: "opted_out" },
      {
        ...baseDrive,
        applicationDeadline: new Date("2026-12-01T00:00:00Z"),
      },
      now
    );
    assert.equal(res.eligible, false);
    assert.equal(res.reasons.length, 2);
  });
});

describe("validation helpers", () => {
  it("validates http and https URLs only", () => {
    assert.equal(isValidHttpUrl("https://example.com/resume.pdf"), true);
    assert.equal(isValidHttpUrl("http://localhost:3000"), true);
    assert.equal(isValidHttpUrl("javascript:alert(1)"), false);
    assert.equal(isValidHttpUrl("not-a-url"), false);
  });

  it("parses bounded numbers accurately", () => {
    assert.equal(parseBoundedNumber("8.5", 0, 10), 8.5);
    assert.equal(parseBoundedNumber(11, 0, 10), null);
    assert.equal(parseBoundedNumber("abc", 0, 10), null);
  });

  it("deduplicates and normalizes string lists", () => {
    assert.deepEqual(
      parseStringList("cse, it, CSE, ece ", { uppercase: true }),
      ["CSE", "IT", "ECE"]
    );
  });
});
