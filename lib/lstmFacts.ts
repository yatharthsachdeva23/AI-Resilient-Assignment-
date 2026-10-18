export interface TargetFact {
  id: number;
  fact: string;
  regex: RegExp;
}

export const TARGET_FACTS: TargetFact[] = [
  { id: 1, fact: "Cipher-9", regex: /cipher[- ]?9/i },
  { id: 2, fact: "Berlin", regex: /berlin/i },
  { id: 3, fact: "03:15 AM", regex: /0?3:15/i },
  { id: 4, fact: "Block-7", regex: /block[- ]?7/i },
  { id: 5, fact: "8492", regex: /8492/ },
  { id: 6, fact: "Dr. Vance", regex: /vance/i },
  { id: 7, fact: "Ch-14", regex: /ch(annel)?[- ]?14/i },
  { id: 8, fact: "Train-4B", regex: /train[- ]?4b/i },
  { id: 9, fact: "Red Scarf", regex: /red[- ]?scarf/i },
  { id: 10, fact: "Blue Horizon", regex: /blue[- ]?horizon/i },
  { id: 11, fact: "Zone-D", regex: /zone[- ]?d/i },
  { id: 12, fact: "42 Files", regex: /42[- ]?files?/i },
  { id: 13, fact: "Agent Cross", regex: /cross/i },
  { id: 14, fact: "Matte Gold", regex: /(matte[- ]?)?gold/i },
  { id: 15, fact: "SOS-99", regex: /sos[- ]?99/i },
];
