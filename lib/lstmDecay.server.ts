import { getServerLstmRubrics } from "@/lib/lstmRubrics.server";
import { getStudentLstmDataset } from "@/lib/lstmFacts";
import { ENGLISH_DICTIONARY_SET } from "@/lib/englishDictionary.server";

export const MAX_BUFFER_CHARS = 240;

/**
 * Computes Levenshtein edit distance between two strings
 */
export function levenshteinDistance(a: string, b: string): number {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
    }
  }
  return d[m][n];
}

const COMMON_ENGLISH_WORDS = new Set([
  "the", "be", "to", "of", "and", "a", "in", "that", "have", "i",
  "it", "for", "not", "on", "with", "he", "as", "you", "do", "at",
  "this", "but", "his", "by", "from", "they", "we", "say", "her", "she",
  "or", "an", "will", "my", "one", "all", "would", "there", "their", "what",
  "so", "up", "out", "if", "about", "who", "get", "which", "go", "me",
  "when", "make", "can", "like", "time", "no", "just", "him", "know", "take",
  "people", "into", "year", "your", "good", "some", "could", "them", "see", "other",
  "than", "then", "now", "look", "only", "come", "its", "over", "think", "also",
  "back", "after", "use", "two", "how", "our", "work", "first", "well", "way",
  "even", "new", "want", "because", "any", "these", "give", "day", "most", "us",
  "is", "are", "was", "were", "been", "has", "had", "code", "item", "unit", "fact",
  "token", "data", "deploy", "system", "report", "intel", "mission", "parameter",
  "callsign", "state", "signal", "sensor", "core", "test", "point", "value"
]);

function hasGibberishStructure(w: string): boolean {
  const word = w.toLowerCase().replace(/[^a-z]/g, "");
  if (word.length <= 3) return false;

  // 1. Consonant cluster >= 4 (without y) e.g. 'ftydfgh'
  if (/[bcdfghjklmnpqrstvwxz]{4,}/i.test(word)) return true;

  // 2. No vowels at all for length >= 4
  if (word.length >= 4 && !/[aeiouy]/i.test(word)) return true;

  // 3. Repeated identical letters >= 3 e.g. 'aaa'
  if (/(.)\1{2,}/.test(word)) return true;

  // 4. Middle-row QWERTY keyboard drumroll e.g. 'hyuftyhuyg', 'tydrfgyuouigy', 'hgyuftghugy'
  const centerCluster = word.match(/[dfghrtyu]/g);
  if (word.length >= 7 && centerCluster && centerCluster.length / word.length >= 0.85) {
    if (/([fgh][fgh])|([tyu][tyu])|(yf)|(fy)|(yg)|(gy)|(hu)|(uh)|(ft)/i.test(word)) {
      return true;
    }
  }

  // 5. Homerow run e.g. 'asdfghjkl'
  if (word.length >= 6 && /^[asdfghjkl]+$/i.test(word)) return true;

  // 6. Top row run e.g. 'qwertyuiop'
  if (word.length >= 6 && /^[qwertyuiop]+$/i.test(word) && !COMMON_ENGLISH_WORDS.has(word)) return true;

  return false;
}

function isLegitWord(w: string, reportWordSet: Set<string>): boolean {
  // Pure digits (e.g. "1", "2", "429")
  if (/^\d+$/.test(w)) return true;

  // Single characters: only 'a' and 'i' are valid stand-alone English words (unless in report)
  if (w.length === 1) {
    return w === "a" || w === "i" || reportWordSet.has(w);
  }

  // Exact match in candidate's report words or mission keyphrases
  if (reportWordSet.has(w)) return true;

  // Exact match in comprehensive English frequency dictionary or common vocabulary
  if (ENGLISH_DICTIONARY_SET.has(w) || COMMON_ENGLISH_WORDS.has(w)) return true;

  // Minor typo on an authentic report keyword/phrase (distance <= 1, or <= 2 for words >= 6 chars)
  for (const rw of reportWordSet) {
    const maxDist = rw.length >= 6 ? 2 : 1;
    if (Math.abs(w.length - rw.length) <= maxDist && levenshteinDistance(w, rw) <= maxDist) {
      return true;
    }
  }

  return false;
}

/**
 * Validates incoming memory input against context pollution and random gibberish.
 * Returns { isPollution: true, reason } if candidate typed keyboard-mashing garbage or padding.
 * Only genuine words from the intel report or standard English vocabulary pass.
 */
export function checkContextPollution(
  input: string,
  rollNumber: string,
  turn: number
): { isPollution: boolean; reason?: string } {
  const words = input.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  if (words.length === 0) return { isPollution: false };

  // 1. Reject repetitive filler sequences (e.g. "a a a" or "test test test")
  if (/\b(\w+)(\s+\1){2,}/i.test(input)) {
    return {
      isPollution: true,
      reason: "Repetitive dummy tokens cannot be ingested into the recurrent cell.",
    };
  }

  // 2. Build comprehensive report word set for this candidate
  const dataset = getStudentLstmDataset(rollNumber);
  const currentFact = dataset.facts && dataset.facts.length >= turn ? dataset.facts[turn - 1] : undefined;
  const rubrics = getServerLstmRubrics(rollNumber);
  const currentRubric = rubrics && rubrics.length >= turn ? rubrics[turn - 1] : undefined;

  const rawWordsList: string[] = [];
  if (currentFact) {
    rawWordsList.push(...currentFact.verboseText.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean));
  }
  if (currentRubric && currentRubric.keyPhrases) {
    rawWordsList.push(...currentRubric.keyPhrases.map((k) => k.toLowerCase()));
  }
  if (dataset.facts) {
    for (const f of dataset.facts) {
      rawWordsList.push(...f.verboseText.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean));
    }
  }

  const reportWordSet = new Set(rawWordsList);

  // 3. Strict Word Legitimacy Check: Every single token must be a recognized word
  for (const w of words) {
    const legit = isLegitWord(w, reportWordSet);
    if (!legit) {
      return {
        isPollution: true,
        reason: `Unrecognized token or artificial sequence ("${w}"). Only genuine words from your intel report or English vocabulary are permitted in the memory cell.`,
      };
    }
  }

  return { isPollution: false };
}

/**
 * Server-Side Recurrent Forget Gate & Memory Cell Simulation
 * Kept strictly isolated on the server to prevent client bundle de-compilation or rule reverse-engineering.
 */

/**
 * Decays a single memory line by removing one word:
 * - Last priority for removal is the actual target word that needs to be stored.
 * - Apart from the target word, removes the longest word first.
 * - If only 1 word remains in the line, it is removed (every turn, every line in the space must delete something).
 */
export function decayLine(line: string, targetWords: string[] | string = []): string {
  const words = line
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length <= 1) {
    // If only 1 word remains in this line, recurrent forget gate forces its deletion on this turn!
    return "";
  }

  // Normalize target words into a Set
  const targetArray = Array.isArray(targetWords)
    ? targetWords
    : typeof targetWords === "string" && targetWords
    ? [targetWords]
    : [];

  const targetSet = new Set(
    targetArray.map((t) => t.toLowerCase().replace(/[^\w]/g, "").trim()).filter(Boolean)
  );

  // Check if a word matches target word (or minor typo of target word)
  function isTargetWord(w: string): boolean {
    if (targetSet.has(w)) return true;
    for (const tw of targetSet) {
      const maxDist = tw.length >= 6 ? 2 : 1;
      if (Math.abs(w.length - tw.length) <= maxDist && levenshteinDistance(w, tw) <= maxDist) {
        return true;
      }
    }
    return false;
  }

  // Find non-target words and find the longest one
  let longestIdx = -1;
  let maxLen = -1;

  for (let i = 0; i < words.length; i++) {
    const isTarget = isTargetWord(words[i]);
    if (!isTarget) {
      if (words[i].length > maxLen) {
        maxLen = words[i].length;
        longestIdx = i;
      }
    }
  }

  // If no non-target word was found (all remaining words are target words),
  // then and only then remove the longest among them
  if (longestIdx === -1) {
    for (let i = 0; i < words.length; i++) {
      if (words[i].length > maxLen) {
        maxLen = words[i].length;
        longestIdx = i;
      }
    }
  }

  if (longestIdx !== -1) {
    words.splice(longestIdx, 1);
  }

  return words.join(" ");
}

export function processRecurrentForgetStep(
  existingItems: string[],
  newItem: string,
  rollNumber: string = ""
): {
  updatedItems: string[];
  combinedBufferText: string;
  bufferLength: number;
  isOverflowed: boolean;
  overflowReason?: string;
} {
  const rubrics = getServerLstmRubrics(rollNumber);
  const targetWords = rubrics.map((r) => r.keyPhrases[0]?.toLowerCase() || "");

  // 1. Recurrent forget decay on all existing lines
  // For every line in the space, delete something: remove longest non-target word first (target word has last priority)
  // If only 1 word remains in a line, it is deleted!
  const decayedItems = existingItems
    .map((item) => decayLine(item, targetWords))
    .filter((it) => it.length > 0);

  // 2. Clean and lower the incoming item
  const cleanNew = newItem
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  // 3. Lower all remaining items and append new item
  const updatedItems = (cleanNew.length > 0 ? [...decayedItems, cleanNew] : decayedItems).map((it) =>
    it.toLowerCase().replace(/[^\w\s]/g, "").replace(/\s+/g, " ").trim()
  );

  const combinedBufferText = updatedItems.join(" | ");
  const bufferLength = combinedBufferText.length;
  const isOverflowed = bufferLength > MAX_BUFFER_CHARS;

  return {
    updatedItems,
    combinedBufferText,
    bufferLength,
    isOverflowed,
    overflowReason: isOverflowed
      ? `💥 MEMORY OVERFLOW: Active buffer reached ${bufferLength} bytes (Strict Limit: ${MAX_BUFFER_CHARS} bytes). Recurrent cell collapsed!`
      : undefined,
  };
}
