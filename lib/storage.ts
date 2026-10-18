export interface AttemptRecord {
  component: "gan" | "vae" | "lstm";
  score: number;
  timestamp: string;
  details?: any;
}

export interface StudentRecord {
  rollNumber: string;
  studentName: string;
  deviceId: string;
  ipAddress: string;
  userAgent: string;
  startedAt: string;
  completedAt?: string;
  timeTakenSeconds?: number;
  photoBase64?: string; // Captured webcam verification snapshot
  strikes: number;
  isFlagged: boolean;
  flagReason?: string;

  // 3 Core Component Best Scores & Attempt Counts
  ganScore: number;
  ganAttempts: number;
  ganAttempted: boolean;

  vaeScore: number;
  vaeAttempts: number;
  vaeAttempted: boolean;

  lstmScore: number;
  lstmAttempts: number;
  lstmAttempted: boolean;

  overallScore: number; // Average of attempted best scores
  history: AttemptRecord[];
}

const globalRecords: Map<string, StudentRecord> = new Map();
const deviceToRollMap: Map<string, string> = new Map();

export const Storage = {
  getStudent(rollNumber: string): StudentRecord | undefined {
    return globalRecords.get(rollNumber.trim().toUpperCase());
  },

  getAllStudents(): StudentRecord[] {
    return Array.from(globalRecords.values()).sort((a, b) => 
      new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    );
  },

  isDeviceAssigned(deviceId: string, rollNumber: string): { locked: boolean; assignedTo?: string } {
    const existingRoll = deviceToRollMap.get(deviceId);
    const cleanRoll = rollNumber.trim().toUpperCase();
    if (existingRoll && existingRoll !== cleanRoll) {
      return { locked: true, assignedTo: existingRoll };
    }
    return { locked: false };
  },

  registerSession(record: {
    rollNumber: string;
    studentName: string;
    deviceId: string;
    ipAddress: string;
    userAgent: string;
    photoBase64?: string;
    startedAt?: string;
  }): StudentRecord {
    const cleanRoll = record.rollNumber.trim().toUpperCase();
    
    const existing = globalRecords.get(cleanRoll);
    if (existing) {
      if (record.photoBase64 && !existing.photoBase64) {
        existing.photoBase64 = record.photoBase64;
      }
      return existing;
    }

    const newRecord: StudentRecord = {
      rollNumber: cleanRoll,
      studentName: record.studentName.trim(),
      deviceId: record.deviceId,
      ipAddress: record.ipAddress,
      userAgent: record.userAgent,
      startedAt: record.startedAt || new Date().toISOString(),
      photoBase64: record.photoBase64,
      strikes: 0,
      isFlagged: false,

      ganScore: 0,
      ganAttempts: 0,
      ganAttempted: false,

      vaeScore: 0,
      vaeAttempts: 0,
      vaeAttempted: false,

      lstmScore: 0,
      lstmAttempts: 0,
      lstmAttempted: false,

      overallScore: 0,
      history: [],
    };

    globalRecords.set(cleanRoll, newRecord);
    deviceToRollMap.set(record.deviceId, cleanRoll);
    return newRecord;
  },

  updatePhoto(rollNumber: string, photoBase64: string): StudentRecord | undefined {
    const student = globalRecords.get(rollNumber.trim().toUpperCase());
    if (student) {
      student.photoBase64 = photoBase64;
    }
    return student;
  },

  recordAttempt(
    rollNumber: string,
    component: "gan" | "vae" | "lstm",
    score: number,
    details?: any
  ): StudentRecord | undefined {
    const student = globalRecords.get(rollNumber.trim().toUpperCase());
    if (!student) return undefined;

    const attempt: AttemptRecord = {
      component,
      score,
      timestamp: new Date().toISOString(),
      details,
    };
    student.history.push(attempt);

    if (component === "gan") {
      student.ganAttempts += 1;
      student.ganAttempted = true;
      if (score > student.ganScore) student.ganScore = score;
    } else if (component === "vae") {
      student.vaeAttempts += 1;
      student.vaeAttempted = true;
      if (score > student.vaeScore) student.vaeScore = score;
    } else if (component === "lstm") {
      student.lstmAttempts += 1;
      student.lstmAttempted = true;
      if (score > student.lstmScore) student.lstmScore = score;
    }

    // Recompute overall composite score across the 3 labs
    const components = [student.ganScore, student.vaeScore, student.lstmScore];
    student.overallScore = Math.round((components[0] + components[1] + components[2]) / 3);

    return student;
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
};
