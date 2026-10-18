import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { VERBOSE_STORY_FACTS } from "@/lib/lstmFacts";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { rollNumber, memoryBuffer, isTerminatedEarly } = body;

    if (!rollNumber) {
      return NextResponse.json({ success: false, error: "Roll number required." }, { status: 400 });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();
    // Normalize memory buffer to lower case for case-insensitive robust semantic evaluation
    const lowerBuffer = (memoryBuffer || "").toLowerCase();

    // Check which of the 15 verbose story facts survived in the finite memory cell
    const evaluatedFacts = VERBOSE_STORY_FACTS.map((fact) => {
      const survived = fact.keyPhrases.some((phrase) =>
        lowerBuffer.includes(phrase.toLowerCase())
      );
      return {
        id: fact.id,
        label: fact.label,
        survived,
      };
    });

    const survivedCount = evaluatedFacts.filter((f) => f.survived).length;
    const score = Math.round((survivedCount / 15) * 100);

    const updated = Storage.recordAttempt(cleanRoll, "lstm", score, {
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
      evaluatedFacts,
      isTerminatedEarly: !!isTerminatedEarly,
      personalBest: updated?.lstmScore || score,
      student: updated,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "LSTM Evaluation failed" }, { status: 500 });
  }
}
