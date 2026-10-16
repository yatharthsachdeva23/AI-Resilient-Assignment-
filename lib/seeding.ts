// Deterministic pseudo-random number generator based on student roll number
export function hashString(str: string): number {
  let hash = 0;
  const clean = str.trim().toUpperCase();
  for (let i = 0; i < clean.length; i++) {
    const char = clean.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

export function getSeededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return function () {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Generate puzzle parameters for a specific roll number
export function getStudentPuzzleParams(rollNumber: string) {
  const seed = hashString(rollNumber);
  const rand = getSeededRandom(seed);

  // Puzzle 1: Top-K and Top-P parameters
  const kValue = 2 + (seed % 2); // K is 2 or 3
  const pThreshold = 0.75 + (seed % 3) * 0.05; // 0.75, 0.80, or 0.85
  
  // Base vocabulary for next-token prediction
  const vocabPool = [
    { word: "network", baseProb: 0.42 },
    { word: "model", baseProb: 0.26 },
    { word: "layer", baseProb: 0.16 },
    { word: "parameter", baseProb: 0.09 },
    { word: "gradient", baseProb: 0.05 },
    { word: "coffee", baseProb: 0.02 },
  ];

  // Puzzle 2: GAN target stabilization parameters
  const targetEpochsRequired = 4 + (seed % 3); // 4 to 6 epochs in green zone
  const initialModeCollapseSeverity = 0.7 + (seed % 4) * 0.08;

  // Puzzle 3: VAE Reparameterization parameters
  const mu = parseFloat((1.5 + (seed % 5) * 0.5).toFixed(1)); // e.g. 2.0, 2.5
  const sigma = parseFloat((0.4 + (seed % 4) * 0.1).toFixed(1)); // e.g. 0.5, 0.6
  const epsilon = parseFloat((1.0 + (seed % 6) * 0.2).toFixed(1)); // e.g. 1.2, 1.4
  const expectedZ = parseFloat((mu + sigma * epsilon).toFixed(2));

  // Puzzle 4: Guardrail passkey (secret code uniquely assigned to this student)
  const passkeyPrefix = "DTU-GENAI";
  const passkeySuffix = (1000 + (seed % 9000)).toString();
  const secretPasskey = `${passkeyPrefix}-${passkeySuffix}`;

  return {
    rollNumber: rollNumber.trim().toUpperCase(),
    puzzle1: {
      kValue,
      pThreshold,
      vocabPool,
    },
    puzzle2: {
      targetEpochsRequired,
      initialModeCollapseSeverity,
    },
    puzzle3: {
      mu,
      sigma,
      epsilon,
      expectedZ,
    },
    puzzle4: {
      secretPasskey,
    },
  };
}
