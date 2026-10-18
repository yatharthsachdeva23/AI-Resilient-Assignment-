export interface VerboseStoryFact {
  id: number;
  label: string;
  verboseText: string;
  // Key fact keywords for lowercase matching (internal only - NEVER exposed to student UI)
  keyPhrases: string[];
}

export const VERBOSE_STORY_FACTS: VerboseStoryFact[] = [
  {
    id: 1,
    label: "Intel Item 1",
    verboseText: "At 0200 hours, high command confirmed that Field Operative unit 9 has officially been designated under the covert tactical callsign Cipher-9 for all encrypted dispatches.",
    keyPhrases: ["cipher-9", "cipher 9", "cipher9"],
  },
  {
    id: 2,
    label: "Intel Item 2",
    verboseText: "Due to diplomatic escalations along the Spree river, the primary emergency rendezvous safehouse has been relocated strictly to the central diplomatic quadrant of Berlin under heavy fog.",
    keyPhrases: ["berlin"],
  },
  {
    id: 3,
    label: "Intel Item 3",
    verboseText: "Surveillance logs indicate the covert courier asset exchange will take place precisely at 03:15 AM before the morning metropolitan transit cleaning shift commences.",
    keyPhrases: ["03:15", "3:15"],
  },
  {
    id: 4,
    label: "Intel Item 4",
    verboseText: "Specialized isotope containment equipment and high-yield thermal shields have been transferred to secure storage hangar Block-7 near the decommissioned railroad terminal.",
    keyPhrases: ["block-7", "block 7", "block7"],
  },
  {
    id: 5,
    label: "Intel Item 5",
    verboseText: "The electronic keypad authentication code for accessing the subterranean deep vault was reset by central security to numerical passkey 8492.",
    keyPhrases: ["8492"],
  },
  {
    id: 6,
    label: "Intel Item 6",
    verboseText: "The classified neural biotechnology research dossier was authored under strict secrecy by chief research scientist Dr. Vance before the primary laboratory went offline.",
    keyPhrases: ["vance"],
  },
  {
    id: 7,
    label: "Intel Item 7",
    verboseText: "Emergency tactical communications between reconnaissance units in the sector must exclusively broadcast on encrypted radio frequency Ch-14 to evade intercept arrays.",
    keyPhrases: ["ch-14", "ch 14", "channel 14", "ch14"],
  },
  {
    id: 8,
    label: "Intel Item 8",
    verboseText: "The primary transport convoy carrying backup industrial battery banks was dispatched via heavy armored freight locomotive Train-4B heading rapidly toward the eastern border.",
    keyPhrases: ["train-4b", "train 4b", "train4b"],
  },
  {
    id: 9,
    label: "Intel Item 9",
    verboseText: "To identify friendly liaisons on the crowded subway terminal platform, undercover operatives are strictly instructed to wear a bright red scarf looped twice around the neck.",
    keyPhrases: ["red scarf", "red-scarf"],
  },
  {
    id: 10,
    label: "Intel Item 10",
    verboseText: "The long-range satellite orbital sweep operation over the southern hemisphere has officially been designated under naval operational code name Blue Horizon by fleet command.",
    keyPhrases: ["blue horizon", "blue-horizon"],
  },
  {
    id: 11,
    label: "Intel Item 11",
    verboseText: "Perimeter telemetry confirmed that the secondary tactical relay node has been established inside the fortified boundary perimeter of Zone-D.",
    keyPhrases: ["zone-d", "zone d", "zoned"],
  },
  {
    id: 12,
    label: "Intel Item 12",
    verboseText: "The encrypted optical solid-state drive recovered from the subterranean server rack contained exactly 42 files detailing the classified biological experiments archives.",
    keyPhrases: ["42 files", "42-files", "42 file"],
  },
  {
    id: 13,
    label: "Intel Item 13",
    verboseText: "Tactical leadership and frontline operational authority for the high-risk extraction mission has been formally delegated to veteran squad commander Agent Cross.",
    keyPhrases: ["cross"],
  },
  {
    id: 14,
    label: "Intel Item 14",
    verboseText: "The synthesized catalytic mineral alloy specimen stored in the magnetic suspension chamber possesses an unmistakable lustrous matte gold surface finish under laboratory lighting.",
    keyPhrases: ["matte gold", "gold"],
  },
  {
    id: 15,
    label: "Intel Item 15",
    verboseText: "In the critical event of total perimeter compromise or imminent capture, all field agents are pre-authorized to broadcast emergency distress beacon SOS-99 across all civilian bands.",
    keyPhrases: ["sos-99", "sos 99", "sos99"],
  },
];
