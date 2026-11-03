export interface AllowedStudent {
  rollNumber: string;
  normalizedRoll: string;
  studentName: string;
  isTestAccount?: boolean;
}

export const ALLOWED_STUDENTS: AllowedStudent[] = [
  { rollNumber: "23/CS/385", normalizedRoll: "23CS385", studentName: "SATYAM BIRLA" },
  { rollNumber: "23/CS/429", normalizedRoll: "23CS429", studentName: "SYED KAIF ANOWAR" },
  { rollNumber: "23/IT/41", normalizedRoll: "23IT41", studentName: "AYUSH SURANA" },
  { rollNumber: "23/IT/44", normalizedRoll: "23IT44", studentName: "BIPUL KUMAR" },
  { rollNumber: "23/IT/143", normalizedRoll: "23IT143", studentName: "SACHIN CHOPRA" },
  { rollNumber: "23/IT/149", normalizedRoll: "23IT149", studentName: "SANSHUBH GUPTA" },
  { rollNumber: "23/IT/163", normalizedRoll: "23IT163", studentName: "SUMAY MITTAL" },
  { rollNumber: "23/IT/167", normalizedRoll: "23IT167", studentName: "UTKARSH GUPTA" },
  { rollNumber: "23/IT/178", normalizedRoll: "23IT178", studentName: "YASH KALRA" },
  { rollNumber: "23/IT/179", normalizedRoll: "23IT179", studentName: "YASHIT JAIN" },
  { rollNumber: "23/IT/180", normalizedRoll: "23IT180", studentName: "YATHARTH SACHDEVA" },
  { rollNumber: "23/IT/206", normalizedRoll: "23IT206", studentName: "VANSH" },
  { rollNumber: "23/IT/209", normalizedRoll: "23IT209", studentName: "ARYAN GOEL" },
  { rollNumber: "23/ME/53", normalizedRoll: "23ME53", studentName: "ANSH KOTNALA" },
  { rollNumber: "23/ME/281", normalizedRoll: "23ME281", studentName: "VANSH SACHDEVA" },
  { rollNumber: "23/SE/85", normalizedRoll: "23SE85", studentName: "KARTAVYA RUSTAGI" },

  // 3 Dedicated Testing Accounts
  { rollNumber: "23/IT/991", normalizedRoll: "23IT991", studentName: "TEST CANDIDATE 1", isTestAccount: true },
  { rollNumber: "23/TEST/01", normalizedRoll: "23TEST01", studentName: "TEST CANDIDATE 1", isTestAccount: true },

  { rollNumber: "23/IT/992", normalizedRoll: "23IT992", studentName: "TEST CANDIDATE 2", isTestAccount: true },
  { rollNumber: "23/TEST/02", normalizedRoll: "23TEST02", studentName: "TEST CANDIDATE 2", isTestAccount: true },

  { rollNumber: "23/IT/993", normalizedRoll: "23IT993", studentName: "TEST CANDIDATE 3", isTestAccount: true },
  { rollNumber: "23/TEST/03", normalizedRoll: "23TEST03", studentName: "TEST CANDIDATE 3", isTestAccount: true },
];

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
