import type { ItemReport, MatchSuggestion } from "@/types/found";

const STOP_WORDS = new Set([
  "the",
  "and",
  "with",
  "from",
  "near",
  "that",
  "this",
  "have",
  "lost",
  "found",
  "item",
  "area",
  "block",
  "inside",
  "campus",
]);

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
  );
}

function dayDifference(dateA: string, dateB: string): number {
  const a = new Date(dateA).getTime();
  const b = new Date(dateB).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 999;
  return Math.abs(Math.round((a - b) / (1000 * 60 * 60 * 24)));
}

/**
 * Rule-based potential match engine (PRODUCT.md Phase 1).
 * Evaluates category, keywords, color, location, and date proximity.
 * IMPORTANT: Algorithmic matching is strictly a suggestion — never proof of ownership.
 */
export function computePotentialMatches(
  source: ItemReport,
  allItems: ItemReport[],
  minScore = 35
): MatchSuggestion[] {
  if (source.status === "Returned" || source.status === "Closed/Withdrawn") {
    return [];
  }

  const sourceTokens = tokenize(`${source.title} ${source.description}`);

  const candidates = allItems.filter(
    (item) =>
      item.id !== source.id &&
      item.type !== source.type &&
      item.status !== "Returned" &&
      item.status !== "Closed/Withdrawn"
  );

  const suggestions: MatchSuggestion[] = [];

  for (const candidate of candidates) {
    let score = 0;
    const reasons: string[] = [];

    // 1. Category (35 pts)
    if (candidate.category === source.category) {
      score += 35;
      reasons.push(`Same category (${candidate.category})`);
    }

    // 2. Keyword overlap (up to 30 pts)
    const candTokens = tokenize(`${candidate.title} ${candidate.description}`);
    const overlap = [...sourceTokens].filter((t) => candTokens.has(t));
    if (overlap.length > 0) {
      const kwPoints = Math.min(30, overlap.length * 12);
      score += kwPoints;
      reasons.push(`Shared keywords: ${overlap.slice(0, 3).join(", ")}`);
    }

    // 3. Color match (15 pts)
    if (
      source.color &&
      candidate.color &&
      source.color.trim().toLowerCase() === candidate.color.trim().toLowerCase()
    ) {
      score += 15;
      reasons.push(`Matching color (${candidate.color})`);
    }

    // 4. Campus zone proximity (10 pts)
    if (candidate.location === source.location) {
      score += 10;
      reasons.push(`Same zone (${candidate.location})`);
    }

    // 5. Date proximity (10 pts)
    const diffDays = dayDifference(source.date, candidate.date);
    if (diffDays <= 2) {
      score += 10;
      reasons.push(diffDays === 0 ? "Same day" : `Within ${diffDays} day(s)`);
    } else if (diffDays <= 7) {
      score += 5;
      reasons.push(`Within ${diffDays} days`);
    }

    if (score >= minScore) {
      suggestions.push({
        candidate,
        confidence: Math.min(98, score),
        reasons,
      });
    }
  }

  return suggestions.sort((a, b) => b.confidence - a.confidence);
}
