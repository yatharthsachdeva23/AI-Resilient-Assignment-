/**
 * Server-Side LSTM Evaluation Rubrics and Secret Keyphrases.
 * This file is STRICTLY SERVER-ONLY.
 * NEVER import this file into any 'use client' component or client-accessible bundle!
 */

export interface ServerFactRubric {
  id: number;
  label: string;
  keyPhrases: string[];
}

export const SERVER_LSTM_RUBRICS: Record<string, ServerFactRubric[]> = {
  "23CS385": [],
  "23CS429": [],
  "23IT41": [],
  "23IT44": [],
  "23IT143": [],
  "23IT149": [],
  "23IT163": [],
  "23IT167": [],
  "23IT178": [],
  "23IT180": [],
  "23IT206": [],
  "23IT209": [],
  "23ME53": [],
  "23ME281": [],
  "23SE85": []
};

export function getServerLstmRubrics(rollNumber: string): ServerFactRubric[] {
  if (!rollNumber) return SERVER_LSTM_RUBRICS["23IT143"] || [];
  const clean = rollNumber.replace(/[/\-\s]/g, "").toUpperCase();
  return SERVER_LSTM_RUBRICS[clean] || SERVER_LSTM_RUBRICS["23IT143"] || [];
}
