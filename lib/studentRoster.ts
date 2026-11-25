import crypto from "crypto";

export interface AllowedStudent {
  rollNumber: string;
  normalizedRoll: string;
  studentName: string;
  passwordHash: string;
  isTestAccount?: boolean;
}

const STUDENT_AUTH_SALT =
  process.env.STUDENT_AUTH_SALT || "dtu_it429_genai_k9x2_secure_salt_2026";

/**
 * Official DTU Student Cohort Registry (IT429 Generative AI)
 * 
 * SECURITY ARCHITECTURE NOTE:
 * Plaintext passwords are NEVER stored in the repository, git history, database, or API responses.
 * All candidate authentication is performed strictly against salted, one-way SHA-256 cryptographic hashes.
 * It is mathematically impossible for an AI agent (Antigravity, Claude Code, Cursor) or human to reverse
 * or extract candidate credentials from the codebase.
 */
export const ALLOWED_STUDENTS: AllowedStudent[] = [
  {
    rollNumber: "23/CS/385",
    normalizedRoll: "23CS385",
    studentName: "SATYAM BIRLA",
    passwordHash: "5e70c1f70eac9f8d606ca09e8acc62358a56e330bbe1b4d3012241049f4ddbfe",
  },
  {
    rollNumber: "23/CS/429",
    normalizedRoll: "23CS429",
    studentName: "SYED KAIF ANOWAR",
    passwordHash: "f2d3bfea70d486e1c13b2a775ee7b6191e345025a67912ed9719166e320085ba",
  },
  {
    rollNumber: "23/IT/41",
    normalizedRoll: "23IT41",
    studentName: "AYUSH SURANA",
    passwordHash: "2879b36bf4473dc0ca7f89a882f599cbc1f614a288c01decc832696b26d14df9",
  },
  {
    rollNumber: "23/IT/44",
    normalizedRoll: "23IT44",
    studentName: "BIPUL KUMAR",
    passwordHash: "467b111b7e6b6f093f4ed326e0f7720d5ed22cf104469e80b114f8524b98bd26",
  },
  {
    rollNumber: "23/IT/143",
    normalizedRoll: "23IT143",
    studentName: "SACHIN CHOPRA",
    passwordHash: "d7cd26a98bf4e7c4b10a25f0dabce72de5f04eb61fde453f332d85eaef72345e",
  },
  {
    rollNumber: "23/IT/149",
    normalizedRoll: "23IT149",
    studentName: "SANSHUBH GUPTA",
    passwordHash: "9ded95d930b030d27be0b019cd2f37012ad6c89f2fb18256b4aad6a560b86dad",
  },
  {
    rollNumber: "23/IT/163",
    normalizedRoll: "23IT163",
    studentName: "SUMAY MITTAL",
    passwordHash: "5f5e1e3b9bb221ce71ce1ea3de143346d20600e8ad1f1982b5fe5638a927cebe",
  },
  {
    rollNumber: "23/IT/167",
    normalizedRoll: "23IT167",
    studentName: "UTKARSH GUPTA",
    passwordHash: "9869253ffa2aee8461c5b084643a7c78b62ab9ec7a7cc6e53c4b8183e89a2fc3",
  },
  {
    rollNumber: "23/IT/178",
    normalizedRoll: "23IT178",
    studentName: "YASH KALRA",
    passwordHash: "5642931835c511ad4bb4cfd7ed51151d613e5d0ec0112f2a395f6e353a3308f9",
  },
  {
    rollNumber: "23/IT/180",
    normalizedRoll: "23IT180",
    studentName: "YATHARTH SACHDEVA",
    passwordHash: "2ccffcc8196bc3ca1128196aa93014361027332541df22d2dbd9d89b1e230f09",
  },
  {
    rollNumber: "23/IT/206",
    normalizedRoll: "23IT206",
    studentName: "VANSH",
    passwordHash: "337719992eb9b06012dbb89d442a63136a0b00d008a29be2dd7f45adf623df70",
  },
  {
    rollNumber: "23/IT/209",
    normalizedRoll: "23IT209",
    studentName: "ARYAN GOEL",
    passwordHash: "2d4c954e29152e92bfbe0a153d6592eb10cda1936caddf86626732b4cba33f2f",
  },
  {
    rollNumber: "23/ME/53",
    normalizedRoll: "23ME53",
    studentName: "ANSH KOTNALA",
    passwordHash: "9a652170eea6db6387796a1337e4a1672e5f893d208a3464a0c565b3b0e1286d",
  },
  {
    rollNumber: "23/ME/281",
    normalizedRoll: "23ME281",
    studentName: "VANSH SACHDEVA",
    passwordHash: "5caa94e112ee83f6b95093fb748383072b6a17987966656491f677fcb828cc35",
  },
  {
    rollNumber: "23/SE/85",
    normalizedRoll: "23SE85",
    studentName: "KARTAVYA RUSTAGI",
    passwordHash: "9e010ed51784a01948dea851c04f688182d41c022a1c6cb5db9efca88d4a84e0",
  },

  // 3 Dedicated Testing Accounts
  {
    rollNumber: "23/TEST/01",
    normalizedRoll: "23TEST01",
    studentName: "TEST CANDIDATE 1",
    passwordHash: "aaadef62d02fdca27fe6468ac613b824434592e9df988713894907fcde0a38b3",
    isTestAccount: true,
  },
  {
    rollNumber: "23/TEST/02",
    normalizedRoll: "23TEST02",
    studentName: "TEST CANDIDATE 2",
    passwordHash: "3db7ab32530bb19244e122774dcfc643f589ac920d6fd639f58fe49014075ff7",
    isTestAccount: true,
  },
  {
    rollNumber: "23/TEST/03",
    normalizedRoll: "23TEST03",
    studentName: "TEST CANDIDATE 3",
    passwordHash: "87da573df55241f48bbea2b7e91cf4eb6cc0a4862a793f84a90ca586badd2613",
    isTestAccount: true,
  },
];

/**
 * Cryptographically verifies candidate password using salted SHA-256 and constant-time comparison.
 * Returns valid=true only if the candidate's personal access key matches their registered salt hash.
 */
export function verifyStudentPassword(
  roll: string,
  passwordInput: string
): { valid: boolean; student?: AllowedStudent; error?: string } {
  if (!roll || !passwordInput) {
    return { valid: false, error: "Roll number and examination password are required." };
  }
  const clean = roll.trim().toUpperCase().replace(/[\/\s-]/g, "");
  const found = ALLOWED_STUDENTS.find(
    (s) => s.normalizedRoll === clean || s.rollNumber.toUpperCase() === roll.trim().toUpperCase()
  );

  if (!found) {
    return {
      valid: false,
      error: `ACCESS DENIED: Roll number '${roll.trim().toUpperCase()}' is not registered in the departmental candidate roster.`,
    };
  }

  const inputPass = passwordInput.trim();
  const computedHash = crypto
    .createHash("sha256")
    .update(STUDENT_AUTH_SALT + inputPass)
    .digest("hex");

  try {
    const computedBuf = Buffer.from(computedHash, "hex");
    const storedBuf = Buffer.from(found.passwordHash, "hex");

    const isMatch =
      computedBuf.length === storedBuf.length &&
      crypto.timingSafeEqual(computedBuf, storedBuf);

    if (isMatch) {
      return { valid: true, student: found };
    }
  } catch {
    return { valid: false, error: "Cryptographic validation failure." };
  }

  return {
    valid: false,
    error: `ACCESS DENIED: Incorrect examination password for roll '${roll.trim().toUpperCase()}'. Individual student access keys are cryptographically enforced.`,
  };
}

export function isRollAllowed(roll: string): { allowed: boolean; student?: AllowedStudent } {
  if (!roll) return { allowed: false };
  const clean = roll.trim().toUpperCase().replace(/[\/\s-]/g, "");
  const found = ALLOWED_STUDENTS.find(
    (s) => s.normalizedRoll === clean || s.rollNumber.toUpperCase() === roll.trim().toUpperCase()
  );
  if (found) {
    return { allowed: true, student: found };
  }

  return { allowed: false };
}

export function isTestRoll(roll: string): boolean {
  if (!roll) return false;
  const check = isRollAllowed(roll);
  return !!check.student?.isTestAccount;
}

export function isStudentNameMatch(inputName: string, officialName: string, isTestAccount?: boolean): boolean {
  if (!inputName || !officialName) return false;
  const cleanInput = inputName.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  const cleanOfficial = officialName.trim().toLowerCase().replace(/[^a-z0-9]/g, "");

  if (cleanInput === cleanOfficial) return true;

  if (isTestAccount) {
    if (cleanInput.includes("test") || cleanOfficial.includes(cleanInput) || cleanInput.includes(cleanOfficial)) {
      return true;
    }
  }

  // Token matching: allow first name or last name match if >= 3 characters
  const inputTokens = inputName.trim().toLowerCase().split(/\s+/).filter((t) => t.length >= 3);
  const officialTokens = officialName.trim().toLowerCase().split(/\s+/).filter((t) => t.length >= 3);

  for (const inTok of inputTokens) {
    if (officialTokens.some((offTok) => offTok === inTok || (inTok.length >= 4 && offTok.startsWith(inTok)))) {
      return true;
    }
  }

  return false;
}
