import { describe, expect, it } from "vitest";
import {
  computePotentialMatches,
  detectPotentialDuplicates,
} from "@/lib/matching";
import type { ItemReport } from "@/types/found";

const foundEarbuds: ItemReport = {
  id: "FND-2041",
  type: "found",
  title: "Matte Black Wireless Earbuds",
  category: "Electronics",
  description: "Charging case left in quiet reading bay near window.",
  color: "Black",
  date: "2026-12-06",
  time: "10:15",
  location: "Central Library",
  locationDetail: "2nd Floor Bay 4",
  privateDetails: "Teal dot sticker inside lid",
  status: "Reported",
  reporterId: "usr-custodian-1",
  reporterName: "Ramesh Gowda",
  custodianHolder: "Central Library Counter",
  createdAt: "2026-12-06T10:30:00Z",
  updatedAt: "2026-12-06T10:30:00Z",
};

const lostEarbuds: ItemReport = {
  id: "LST-1088",
  type: "lost",
  title: "Black Wireless Earbuds Charging Case",
  category: "Electronics",
  description: "Lost matte black wireless earbuds while studying before lab.",
  color: "Black",
  date: "2026-12-06",
  time: "09:50",
  location: "Central Library",
  locationDetail: "2nd Floor Reading Tables",
  privateDetails: "Teal dot sticker inside lid",
  status: "Reported",
  reporterId: "usr-student-1",
  reporterName: "Ananya Rao",
  custodianHolder: "Owner Seeking Item",
  createdAt: "2026-12-06T11:00:00Z",
  updatedAt: "2026-12-06T11:00:00Z",
};

const foundBottle: ItemReport = {
  id: "FND-2038",
  type: "found",
  title: "Brushed Steel Insulated Water Bottle",
  category: "Bottles & Essentials",
  description: "750 ml stainless steel flask with loop cap.",
  color: "Silver",
  date: "2026-12-05",
  time: "16:40",
  location: "CSE Block",
  locationDetail: "Seminar Hall 2",
  privateDetails: "Two dents on base",
  status: "Reported",
  reporterId: "usr-faculty-1",
  reporterName: "Dr. Karthik Hegde",
  custodianHolder: "CSE Block Desk",
  createdAt: "2026-12-05T17:00:00Z",
  updatedAt: "2026-12-05T17:00:00Z",
};

describe("Rule-Based Potential Match & Duplicate Detection", () => {
  it("ranks a realistic lost/found earbuds pair with high confidence and explainable reasons", () => {
    const matches = computePotentialMatches(lostEarbuds, [
      foundEarbuds,
      foundBottle,
    ]);
    expect(matches.length).toBe(1);
    expect(matches[0].candidate.id).toBe("FND-2041");
    expect(matches[0].confidence).toBeGreaterThanOrEqual(80);
    expect(matches[0].reasons.join(" ")).toContain("Same category");
    expect(matches[0].reasons.join(" ")).toContain("Matching color");
  });

  it("does not match unrelated categories/zones or already Returned items", () => {
    const returnedEarbuds: ItemReport = {
      ...foundEarbuds,
      id: "FND-2099",
      status: "Returned",
    };

    const matches = computePotentialMatches(lostEarbuds, [
      foundBottle,
      returnedEarbuds,
    ]);
    expect(matches).toHaveLength(0);
  });

  it("detects probable duplicate active reports of the same type", () => {
    const duplicates = detectPotentialDuplicates(
      {
        type: "found",
        title: "Black Wireless Earbuds Case",
        category: "Electronics",
        description: "Found matte black earbuds in reading bay",
        color: "Black",
        location: "Central Library",
        date: "2026-12-06",
      },
      [foundEarbuds, foundBottle]
    );
    expect(duplicates.length).toBe(1);
    expect(duplicates[0].candidate.id).toBe("FND-2041");
    expect(duplicates[0].similarity).toBeGreaterThanOrEqual(48);
  });
});
