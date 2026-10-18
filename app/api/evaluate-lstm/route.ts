import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { getStudentLstmDataset } from "@/lib/lstmFacts";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { rollNumber, memoryBuffer, isTerminatedEarly } = body;

    if (!rollNumber) {
      return NextResponse.json({ success: false, error: "Roll number required." }, { status: 400 });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();
    // Retrieve unique 15-item dataset assigned to this candidate
    const dataset = getStudentLstmDataset(cleanRoll);

    // Normalize memory buffer to lower case and strip distracting punctuation for robust semantic matching
    const rawBuffer = (memoryBuffer || "").toLowerCase();
    const normalizedBuffer = rawBuffer.replace(/[.,\/#!$%\^&\*;:{}=\_`~()]/g, " ");

    // Check which of the 15 verbose story facts survived in the finite memory cell
    const evaluatedFacts = dataset.facts.map((fact) => {
      const survived = fact.keyPhrases.some((phrase) => {
        const pLower = phrase.toLowerCase();
        return rawBuffer.includes(pLower) || normalizedBuffer.includes(pLower);
      });
      return {
        id: fact.id,
        label: fact.label,
        survived,
      };
    });

    const survivedCount = evaluatedFacts.filter((f) => f.survived).length;
    const score = Math.round((survivedCount / 15) * 100);

    const updated = await Storage.recordAttempt(cleanRoll, "lstm", score, {
      themeTitle: dataset.themeTitle,
      survivedCount,
      totalFacts: 15,
      isTerminatedEarly: !!isTerminatedEarly,
      bufferLength: memoryBuffer?.length || 0,
      evaluatedAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      score,
      survivedCount,
      totalFacts: 15,
      themeTitle: dataset.themeTitle,
      evaluatedFacts,
      isTerminatedEarly: !!isTerminatedEarly,
      personalBest: updated.lstmScore,
      totalAttempts: updated.lstmAttempts,
      student: updated,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "LSTM Evaluation failed" }, { status: 500 });
  }
}
