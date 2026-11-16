export interface AllowedStudent {
  rollNumber: string;
  normalizedRoll: string;
  studentName: string;
  password?: string;
  isTestAccount?: boolean;
}

export const ALLOWED_STUDENTS: AllowedStudent[] = [
  { rollNumber: "23/CS/385", normalizedRoll: "23CS385", studentName: "SATYAM BIRLA", password: "Satyam#385@DTU" },
  { rollNumber: "23/CS/429", normalizedRoll: "23CS429", studentName: "SYED KAIF ANOWAR", password: "Kaif#429@DTU" },
  { rollNumber: "23/IT/41", normalizedRoll: "23IT41", studentName: "AYUSH SURANA", password: "Ayush#41@DTU" },
  { rollNumber: "23/IT/44", normalizedRoll: "23IT44", studentName: "BIPUL KUMAR", password: "Bipul#44@DTU" },
  { rollNumber: "23/IT/143", normalizedRoll: "23IT143", studentName: "SACHIN CHOPRA", password: "Sachin#143@DTU" },
  { rollNumber: "23/IT/149", normalizedRoll: "23IT149", studentName: "SANSHUBH GUPTA", password: "Sanshubh#149@DTU" },
  { rollNumber: "23/IT/163", normalizedRoll: "23IT163", studentName: "SUMAY MITTAL", password: "Sumay#163@DTU" },
  { rollNumber: "23/IT/167", normalizedRoll: "23IT167", studentName: "UTKARSH GUPTA", password: "Utkarsh#167@DTU" },
  { rollNumber: "23/IT/178", normalizedRoll: "23IT178", studentName: "YASH KALRA", password: "Yash#178@DTU" },
  { rollNumber: "23/IT/180", normalizedRoll: "23IT180", studentName: "YATHARTH SACHDEVA", password: "Yatharth#180@DTU" },
  { rollNumber: "23/IT/206", normalizedRoll: "23IT206", studentName: "VANSH", password: "Vansh#206@DTU" },
  { rollNumber: "23/IT/209", normalizedRoll: "23IT209", studentName: "ARYAN GOEL", password: "Aryan#209@DTU" },
  { rollNumber: "23/ME/53", normalizedRoll: "23ME53", studentName: "ANSH KOTNALA", password: "Ansh#53@DTU" },
  { rollNumber: "23/ME/281", normalizedRoll: "23ME281", studentName: "VANSH SACHDEVA", password: "Vansh#281@DTU" },
  { rollNumber: "23/SE/85", normalizedRoll: "23SE85", studentName: "KARTAVYA RUSTAGI", password: "Kartavya#85@DTU" },

  // 3 Dedicated Testing Accounts
  { rollNumber: "23/TEST/01", normalizedRoll: "23TEST01", studentName: "TEST CANDIDATE 1", password: "Test#01@DTU", isTestAccount: true },
  { rollNumber: "23/TEST/02", normalizedRoll: "23TEST02", studentName: "TEST CANDIDATE 2", password: "Test#02@DTU", isTestAccount: true },
  { rollNumber: "23/TEST/03", normalizedRoll: "23TEST03", studentName: "TEST CANDIDATE 3", password: "Test#03@DTU", isTestAccount: true },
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

  // Universal candidate support: fallback password formula DTU@<Roll>#2026
  if (clean.length >= 3 && !/^(ADMIN|TESTBOT|SCANNER|NULL|UNDEFINED|ANONYMOUS)$/i.test(clean)) {
    const dynamicPass = `DTU@${clean}#2026`;
    if (inputPass === dynamicPass || inputPass === `DTU#${clean}@2026`) {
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
      error: `ACCESS DENIED: Incorrect password for roll '${roll.trim().toUpperCase()}'.`,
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
    password: s.password || `DTU@${s.normalizedRoll}#2026`,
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

