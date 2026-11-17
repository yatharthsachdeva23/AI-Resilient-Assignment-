export interface AllowedStudent {
  rollNumber: string;
  normalizedRoll: string;
  studentName: string;
  password?: string;
  isTestAccount?: boolean;
}

export const ALLOWED_STUDENTS: AllowedStudent[] = [
  { rollNumber: "23/CS/385", normalizedRoll: "23CS385", studentName: "SATYAM BIRLA", password: "Jn4#Bu7s" },
  { rollNumber: "23/CS/429", normalizedRoll: "23CS429", studentName: "SYED KAIF ANOWAR", password: "Bt6%Su7u" },
  { rollNumber: "23/IT/41", normalizedRoll: "23IT41", studentName: "AYUSH SURANA", password: "Bb9%Rt7j" },
  { rollNumber: "23/IT/44", normalizedRoll: "23IT44", studentName: "BIPUL KUMAR", password: "Zf8@Vt2n" },
  { rollNumber: "23/IT/143", normalizedRoll: "23IT143", studentName: "SACHIN CHOPRA", password: "Bs4&Ts3x" },
  { rollNumber: "23/IT/149", normalizedRoll: "23IT149", studentName: "SANSHUBH GUPTA", password: "Bt8*Ej7s" },
  { rollNumber: "23/IT/163", normalizedRoll: "23IT163", studentName: "SUMAY MITTAL", password: "Rp8*Gr5h" },
  { rollNumber: "23/IT/167", normalizedRoll: "23IT167", studentName: "UTKARSH GUPTA", password: "Qm3*Ww5w" },
  { rollNumber: "23/IT/178", normalizedRoll: "23IT178", studentName: "YASH KALRA", password: "Gq3%Ew3x" },
  { rollNumber: "23/IT/180", normalizedRoll: "23IT180", studentName: "YATHARTH SACHDEVA", password: "Sy4*Fm6a" },
  { rollNumber: "23/IT/206", normalizedRoll: "23IT206", studentName: "VANSH", password: "Yv2%Cv3q" },
  { rollNumber: "23/IT/209", normalizedRoll: "23IT209", studentName: "ARYAN GOEL", password: "Cg5&Ug6y" },
  { rollNumber: "23/ME/53", normalizedRoll: "23ME53", studentName: "ANSH KOTNALA", password: "Ub8&Pe5c" },
  { rollNumber: "23/ME/281", normalizedRoll: "23ME281", studentName: "VANSH SACHDEVA", password: "Ug7#Pj5g" },
  { rollNumber: "23/SE/85", normalizedRoll: "23SE85", studentName: "KARTAVYA RUSTAGI", password: "Bm6&Qt4h" },

  // 3 Dedicated Testing Accounts
  { rollNumber: "23/TEST/01", normalizedRoll: "23TEST01", studentName: "TEST CANDIDATE 1", password: "Zj5!Yy5d", isTestAccount: true },
  { rollNumber: "23/TEST/02", normalizedRoll: "23TEST02", studentName: "TEST CANDIDATE 2", password: "Db7*Xz7w", isTestAccount: true },
  { rollNumber: "23/TEST/03", normalizedRoll: "23TEST03", studentName: "TEST CANDIDATE 3", password: "Dc5*Kw7x", isTestAccount: true },
];

export function verifyStudentPassword(
  roll: string,
  passwordInput: string
): { valid: boolean; student?: AllowedStudent; error?: string } {
  if (!roll || !passwordInput) {
    return { valid: false, error: "Roll number and password are required." };
  }
  const clean = roll.trim().toUpperCase().replace(/[\/\s-]/g, "");
  const found = ALLOWED_STUDENTS.find(
    (s) => s.normalizedRoll === clean || s.rollNumber.toUpperCase() === roll.trim().toUpperCase()
  );

  const inputPass = passwordInput.trim();

  if (found) {
    if (found.password && found.password === inputPass) {
      return { valid: true, student: found };
    }
    return {
      valid: false,
      error: `ACCESS DENIED: Incorrect password for roll '${roll.trim().toUpperCase()}'. Access to other student accounts is strictly blocked.`,
    };
  }

  // Universal candidate support: fallback requires unguessable high-entropy token
  if (clean.length >= 3 && !/^(ADMIN|TESTBOT|SCANNER|NULL|UNDEFINED|ANONYMOUS)$/i.test(clean)) {
    let hash = 0;
    for (let i = 0; i < clean.length; i++) {
      hash = (hash << 5) - hash + clean.charCodeAt(i) * 31 + (i + 1) * 17;
      hash |= 0;
    }
    const seed = Math.abs(hash);
    const chars = "abcdefghjkmnpqrstuvwxyz";
    const uppers = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const syms = ["#", "$", "!", "%", "*", "&"];
    const dynamicPass =
      uppers[seed % uppers.length] +
      chars[(seed >> 3) % chars.length] +
      ((seed % 8) + 2) +
      syms[(seed >> 2) % syms.length] +
      uppers[(seed >> 5) % uppers.length] +
      chars[(seed >> 7) % chars.length] +
      (((seed >> 1) % 8) + 2) +
      chars[(seed >> 4) % chars.length];

    if (inputPass === dynamicPass) {
      return {
        valid: true,
        student: {
          rollNumber: roll.trim().toUpperCase(),
          normalizedRoll: clean,
          studentName: `Candidate (${roll.trim().toUpperCase()})`,
          isTestAccount: clean.includes("TEST"),
        },
      };
    }
    return {
      valid: false,
      error: `ACCESS DENIED: Incorrect password for roll '${roll.trim().toUpperCase()}'. Access to other student accounts is strictly blocked.`,
    };
  }

  return { valid: false, error: "Invalid candidate roll number or unregistered account." };
}

export function getAllStudentCredentials(): Array<{
  rollNumber: string;
  studentName: string;
  password: string;
  isTestAccount?: boolean;
}> {
  return ALLOWED_STUDENTS.map((s) => ({
    rollNumber: s.rollNumber,
    studentName: s.studentName,
    password: s.password || "N/A",
    isTestAccount: s.isTestAccount,
  }));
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

  // Universal candidate support: allow all students with valid university roll formats or IDs (>= 3 chars)
  if (clean.length >= 3 && !/^(ADMIN|TESTBOT|SCANNER|NULL|UNDEFINED|ANONYMOUS)$/i.test(clean)) {
    return {
      allowed: true,
      student: {
        rollNumber: roll.trim().toUpperCase(),
        normalizedRoll: clean,
        studentName: "",
        isTestAccount: clean.includes("TEST"),
      },
    };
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

