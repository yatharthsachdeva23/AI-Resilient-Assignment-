export interface StudentRecord {
  rollNumber: string;
  studentName: string;
  deviceFingerprint: string;
  ipAddress: string;
  userAgent: string;
  startedAt: string;
  completedAt?: string;
  timeTakenSeconds?: number;
  strikes: number; // For tab switches or lost focus
  isFlagged: boolean;
  flagReason?: string;
  puzzleProgress: {
    p1Completed: boolean;
    p2Completed: boolean;
    p3Completed: boolean;
    p4Completed: boolean;
  };
  score: number;
}

// Global in-memory cache for serverless lifecycle (persists across warm invocations)
// For permanent production, Supabase or Vercel KV can be plugged in seamlessly.
const globalRecords: Map<string, StudentRecord> = new Map();
const fingerprintToRollMap: Map<string, string> = new Map();

export const Storage = {
  getStudent(rollNumber: string): StudentRecord | undefined {
    return globalRecords.get(rollNumber.trim().toUpperCase());
  },

  getAllStudents(): StudentRecord[] {
    return Array.from(globalRecords.values()).sort((a, b) => 
      new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    );
  },

  isDeviceAssigned(fingerprint: string, rollNumber: string): { locked: boolean; assignedTo?: string } {
    const existingRoll = fingerprintToRollMap.get(fingerprint);
    const cleanRoll = rollNumber.trim().toUpperCase();
    if (existingRoll && existingRoll !== cleanRoll) {
      return { locked: true, assignedTo: existingRoll };
    }
    return { locked: false };
  },

  registerSession(record: Omit<StudentRecord, "score" | "strikes" | "isFlagged" | "puzzleProgress">): StudentRecord {
    const cleanRoll = record.rollNumber.trim().toUpperCase();
    
    // Check if record already exists
    const existing = globalRecords.get(cleanRoll);
    if (existing) {
      return existing;
    }

    const newRecord: StudentRecord = {
      ...record,
      rollNumber: cleanRoll,
      strikes: 0,
      isFlagged: false,
      score: 0,
      puzzleProgress: {
        p1Completed: false,
        p2Completed: false,
        p3Completed: false,
        p4Completed: false,
      },
    };

    globalRecords.set(cleanRoll, newRecord);
    fingerprintToRollMap.set(record.deviceFingerprint, cleanRoll);
    return newRecord;
  },

  recordStrike(rollNumber: string, reason: string): StudentRecord | undefined {
    const student = globalRecords.get(rollNumber.trim().toUpperCase());
    if (student) {
      student.strikes += 1;
      if (student.strikes >= 3) {
        student.isFlagged = true;
        student.flagReason = `Multiple tab switch / focus loss violations: ${reason}`;
      }
    }
    return student;
  },

  flagStudent(rollNumber: string, reason: string): StudentRecord | undefined {
    const student = globalRecords.get(rollNumber.trim().toUpperCase());
    if (student) {
      student.isFlagged = true;
      student.flagReason = reason;
    }
    return student;
  },

  updatePuzzleProgress(
    rollNumber: string, 
    puzzle: "p1" | "p2" | "p3" | "p4", 
    completed: boolean
  ): StudentRecord | undefined {
    const student = globalRecords.get(rollNumber.trim().toUpperCase());
    if (!student) return undefined;

    if (puzzle === "p1") student.puzzleProgress.p1Completed = completed;
    if (puzzle === "p2") student.puzzleProgress.p2Completed = completed;
    if (puzzle === "p3") student.puzzleProgress.p3Completed = completed;
    if (puzzle === "p4") student.puzzleProgress.p4Completed = completed;

    // Calculate score: 25 points each
    let totalScore = 0;
    if (student.puzzleProgress.p1Completed) totalScore += 25;
    if (student.puzzleProgress.p2Completed) totalScore += 25;
    if (student.puzzleProgress.p3Completed) totalScore += 25;
    if (student.puzzleProgress.p4Completed) totalScore += 25;
    student.score = totalScore;

    if (totalScore === 100 && !student.completedAt) {
      student.completedAt = new Date().toISOString();
      student.timeTakenSeconds = Math.round(
        (new Date(student.completedAt).getTime() - new Date(student.startedAt).getTime()) / 1000
      );
    }

    return student;
  },
};
