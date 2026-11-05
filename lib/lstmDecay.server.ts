export const MAX_BUFFER_CHARS = 240;

/**
 * Server-Side Recurrent Forget Gate & Memory Cell Simulation
 * Kept strictly isolated on the server to prevent client bundle de-compilation or rule reverse-engineering.
 */

// Internal recurrent forgetting dictionary (never sent to client)
const FORGET_GATE_WEIGHTS: Record<string, number> = {
  the: 0.95, a: 0.95, an: 0.95, in: 0.9, on: 0.9, at: 0.9, to: 0.9, for: 0.9,
  of: 0.9, with: 0.85, by: 0.85, from: 0.85, is: 0.85, was: 0.85, will: 0.85,
  be: 0.85, and: 0.8, or: 0.8, under: 0.8, over: 0.8, all: 0.8, our: 0.8,
  this: 0.75, that: 0.75, unit: 0.7, secure: 0.7, field: 0.7, primary: 0.7,
};

export function processRecurrentForgetStep(
  existingItems: string[],
  newItem: string
): {
  updatedItems: string[];
  combinedBufferText: string;
  bufferLength: number;
  isOverflowed: boolean;
  overflowReason?: string;
} {
  const trimmedNew = newItem.trim();

  // 1. Recurrent forget decay on existing items
  const decayedItems = existingItems
    .map((item) => {
      const words = item.trim().split(/\s+/).filter(Boolean);
      if (words.length <= 1) return "";

      // Find highest decay probability word
      let bestIdx = -1;
      let highestWeight = -1;

      for (let i = 0; i < words.length; i++) {
        const lower = words[i].toLowerCase();
        const weight = FORGET_GATE_WEIGHTS[lower] || (/[0-9\-]/.test(words[i]) ? 0.05 : 0.5);
        if (weight > highestWeight) {
          highestWeight = weight;
          bestIdx = i;
        }
      }

      if (bestIdx === -1) bestIdx = 0;
      words.splice(bestIdx, 1);
      return words.join(" ");
    })
    .filter((item) => item.length > 0);

  // 2. Append new distilled item
  const updatedItems = [...decayedItems, trimmedNew];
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
