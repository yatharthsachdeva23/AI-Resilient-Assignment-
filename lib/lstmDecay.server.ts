import { getServerLstmRubrics } from "@/lib/lstmRubrics.server";

export const MAX_BUFFER_CHARS = 240;

/**
 * Server-Side Recurrent Forget Gate & Memory Cell Simulation
 * Kept strictly isolated on the server to prevent client bundle de-compilation or rule reverse-engineering.
 */

/**
 * Decays a single memory line by removing one word:
 * - Last priority for removal is the actual target word that needs to be stored.
 * - Apart from the target word, removes the longest word first.
 * - If words.length <= 1, keeps the line so distilled items persist in the recurrent cell.
 */
export function decayLine(line: string, targetWord: string = ""): string {
  const words = line
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length <= 1) {
    return words.join(" ");
  }

  const targetLower = targetWord.toLowerCase().replace(/[^\w]/g, "").trim();

  // Find non-target words and find the longest one
  let longestIdx = -1;
  let maxLen = -1;

  for (let i = 0; i < words.length; i++) {
    const isTarget = targetLower && words[i] === targetLower;
    if (!isTarget) {
      if (words[i].length > maxLen) {
        maxLen = words[i].length;
        longestIdx = i;
      }
    }
  }

  // If no non-target word was found (all remaining words are the target word),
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
  // For every line in the space, remove the longest non-target word first (target word has last priority)
  const decayedItems = existingItems.map((item, lineIdx) => {
    const targetWord = targetWords[lineIdx] || "";
    return decayLine(item, targetWord);
  }).filter((it) => it.length > 0);

  // 2. Clean and lower the incoming item
  const cleanNew = newItem
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  // 3. Lower all remaining items and append new item
  const updatedItems = [...decayedItems, cleanNew].map((it) =>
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
