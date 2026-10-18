import { NextRequest, NextResponse } from "next/server";
import { Storage } from "@/lib/storage";
import { TARGET_FACTS } from "@/lib/lstmFacts";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { rollNumber, memoryBuffer, isTerminatedEarly } = body;

    if (!rollNumber) {
      return NextResponse.json({ success: false, error: "Roll number required." }, { status: 400 });
    }

    const cleanRoll = rollNumber.trim().toUpperCase();
    const text = (memoryBuffer || "").trim();

    // Check which of the 15 facts survived in the final memory buffer
    const evaluatedFacts = TARGET_FACTS.map((tf) => {
      const survived = tf.regex.test(text);
      return {
        id: tf.id,
        fact: tf.fact,
        survived,
      };
    });

    const survivedCount = evaluatedFacts.filter((f) => f.survived).length;
    const score = Math.round((survivedCount / 15) * 100);

    const updated = Storage.recordAttempt(cleanRoll, "lstm", score, {
      survivedCount,
      totalFacts: 15,
      isTerminatedEarly: !!isTerminatedEarly,
      bufferLength: text.length,
      evaluatedAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      score,
      survivedCount,
      totalFacts: 15,
      evaluatedFacts,
      isTerminatedEarly: !!isTerminatedEarly,
      student: updated,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "LSTM Evaluation failed" }, { status: 500 });
  }
}
