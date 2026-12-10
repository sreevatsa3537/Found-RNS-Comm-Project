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

const lostBottleDifferentDate: ItemReport = {
  id: "LST-1095",
  type: "lost",
  title: "Silver Insulated Steel Bottle",
  category: "Bottles & Essentials",
  description: "Left my 750 ml steel flask after seminar.",
  color: "Silver",
  date: "2026-12-06",
  time: "17:00",
  location: "CSE Block",
  locationDetail: "Seminar Hall 2",
  privateDetails: "IEEE sticker near base",
  status: "Reported",
  reporterId: "usr-student-1",
  reporterName: "Ananya Rao",
  custodianHolder: "Owner Seeking Item",
  createdAt: "2026-12-06T17:15:00Z",
  updatedAt: "2026-12-06T17:15:00Z",
};

const lostNotebookUnrelated: ItemReport = {
  id: "LST-1099",
  type: "lost",
  title: "Red Spiral Physics Journal",
  category: "Books & Stationery",
  description: "Hardcover red journal with lab graphs.",
  color: "Red",
  date: "2026-11-10",
  time: "14:00",
  location: "Sports Ground & Quadrangle",
  locationDetail: "Bleachers",
  privateDetails: "Name written inside",
  status: "Reported",
  reporterId: "usr-student-2",
  reporterName: "Vikram Shenoy",
  custodianHolder: "Owner Seeking Item",
  createdAt: "2026-11-10T15:00:00Z",
  updatedAt: "2026-11-10T15:00:00Z",
};

describe("Rule-Based Potential Match & Duplicate Detection", () => {
  it("ranks realistic lost/found pairs with high confidence and explainable reasons", () => {
    const earbudMatches = computePotentialMatches(lostEarbuds, [
      foundEarbuds,
      foundBottle,
    ]);
    expect(earbudMatches).toHaveLength(1);
    expect(earbudMatches[0].candidate.id).toBe("FND-2041");
    expect(earbudMatches[0].confidence).toBeGreaterThanOrEqual(80);
    expect(earbudMatches[0].reasons.join(" ")).toContain("Same category");
    expect(earbudMatches[0].reasons.join(" ")).toContain("Matching color");

    const bottleMatches = computePotentialMatches(lostBottleDifferentDate, [
      foundEarbuds,
      foundBottle,
    ]);
    expect(bottleMatches).toHaveLength(1);
    expect(bottleMatches[0].candidate.id).toBe("FND-2038");
    expect(bottleMatches[0].confidence).toBeGreaterThanOrEqual(75);
  });

  it("does not match unrelated items, same-type reports, Returned items, or Closed/Withdrawn items", () => {
    const returnedEarbuds: ItemReport = {
      ...foundEarbuds,
      id: "FND-2099",
      status: "Returned",
    };
    const withdrawnEarbuds: ItemReport = {
      ...foundEarbuds,
      id: "FND-2098",
      status: "Closed/Withdrawn",
    };

    expect(
      computePotentialMatches(lostEarbuds, [
        foundBottle,
        returnedEarbuds,
        withdrawnEarbuds,
        lostEarbuds,
      ])
    ).toHaveLength(0);

    expect(
      computePotentialMatches(lostNotebookUnrelated, [foundEarbuds, foundBottle])
    ).toHaveLength(0);
  });

  it("detects probable duplicate active reports of the same type and ignores unrelated drafts", () => {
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
    expect(duplicates).toHaveLength(1);
    expect(duplicates[0].candidate.id).toBe("FND-2041");
    expect(duplicates[0].similarity).toBeGreaterThanOrEqual(48);

    const nonDuplicates = detectPotentialDuplicates(
      {
        type: "found",
        title: "Yellow Umbrella",
        category: "Bags & Apparel",
        description: "Folding umbrella near main gate",
        color: "Yellow",
        location: "Main Gate Security Office",
        date: "2026-12-10",
      },
      [foundEarbuds, foundBottle]
    );
    expect(nonDuplicates).toHaveLength(0);
  });
});
