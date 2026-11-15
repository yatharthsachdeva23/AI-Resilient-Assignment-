/**
 * Server-Side LSTM Evaluation Rubrics and Secret Keyphrases.
 * This file is STRICTLY SERVER-ONLY.
 * NEVER import this file into any 'use client' component or client-accessible bundle!
 */

import { getStudentLstmDataset } from "@/lib/lstmFacts";

export interface ServerFactRubric {
  id: number;
  label: string;
  keyPhrases: string[];
}

export const SERVER_LSTM_RUBRICS: Record<string, ServerFactRubric[]> = {
  "23CS385": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "trench"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "hadal"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "vent"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "chamber"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "passkey"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "aris"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "sonar"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "battery"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "beacon"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "abyssal"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "sector"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "recorder"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "reid"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "green"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "mayday"
      ]
    }
  ],
  "23CS429": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "zephyr"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "cumulus"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "ballast"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "hangar"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "passcode"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "leila"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "channel"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "aurora"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "violet"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "zenith"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "corridor"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "barometer"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "dante"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "copper"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "alert"
      ]
    }
  ],
  "23IT41": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "nomad"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "mirage"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "departure"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "depot"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "combination"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "tariq"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "frequency"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "titan"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "yellow"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "duststorm"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "ridge"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "odometer"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "malik"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "crimson"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "flare"
      ]
    }
  ],
  "23IT44": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "orbital"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "perigee"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "gimbal"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "module"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "access"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "elena"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "microwave"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "orion"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "cyan"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "photosynthetic"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "zone"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "telemetry"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "zhang"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "silver"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "distress"
      ]
    }
  ],
  "23IT143": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "cipher"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "berlin"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "courier"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "hangar"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "passkey"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "vance"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "frequency"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "locomotive"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "scarf"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "horizon"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "perimeter"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "archive"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "cross"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "gold"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "beacon"
      ]
    }
  ],
  "23IT149": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "vostok"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "baikal"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "furnace"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "tender"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "governor"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "ivan"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "telegraph"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "express"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "plume"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "blizzard"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "track"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "records"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "boris"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "tungsten"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "siren"
      ]
    }
  ],
  "23IT163": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "borer"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "obsidian"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "seismic"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "shaft"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "locker"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "mira"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "feeder"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "colossus"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "emerald"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "bedrock"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "cavern"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "vibration"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "seth"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "amethyst"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "alarm"
      ]
    }
  ],
  "23IT167": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "spider"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "canopy"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "mapping"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "outpost"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "recharge"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "silva"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "channel"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "jaguar"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "band"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "jungle"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "quadrant"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "footage"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "diego"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "bronze"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "flare"
      ]
    }
  ],
  "23IT178": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "citadel"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "cloud"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "ritual"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "tower"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "rune"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "theron"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "telepath"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "falcon"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "ribbon"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "aether"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "bastion"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "scrolls"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "cormac"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "sapphire"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "ward"
      ]
    }
  ],
  "23IT180": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "glacier"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "vostok"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "extraction"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "shelter"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "archive"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "nansen"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "antenna"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "blizzard"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "parka"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "polaris"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "sector"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "samples"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "larsen"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "paleoclimate"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "mayday"
      ]
    }
  ],
  "23IT206": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "ronin"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "gorge"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "patrol"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "armory"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "cipher"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "kenshin"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "band"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "cruiser"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "medallion"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "shogunate"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "bastion"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "diagnostics"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "hanzo"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "platinum"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "alarm"
      ]
    }
  ],
  "23IT209": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "magma"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "caldera"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "pressure"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "refinery"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "valve"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "vulcan"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "radio"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "crawler"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "scarf"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "inferno"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "conduit"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "gauges"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "magnus"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "obsidian"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "purge"
      ]
    }
  ],
  "23ME53": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "gantry"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "crater"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "ignition"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "hangar"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "rotary"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "aldrin"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "frequency"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "apollo"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "patch"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "selenology"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "trench"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "transcripts"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "gordon"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "steel"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "siren"
      ]
    }
  ],
  "23ME281": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "colony"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "summit"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "watering"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "greenhouse"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "pantry"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "maya"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "citizen"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "pulley"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "denim"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "solaris"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "parapet"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "journals"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "jonas"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "rusted"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "beacon"
      ]
    }
  ],
  "23SE85": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "quantum"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "nebula"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "cooling"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "chamber"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "override"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "heisenberg"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "microwave"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "voyager"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "wrap"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "entanglement"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "manifold"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "states"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "dirac"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "palladium"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "reboot"
      ]
    }
  ]
};

export function getServerLstmRubrics(rollNumber: string): ServerFactRubric[] {
  if (!rollNumber) return SERVER_LSTM_RUBRICS["23IT143"] || [];
  const clean = rollNumber.replace(/[/\-\s]/g, "").toUpperCase();
  if (SERVER_LSTM_RUBRICS[clean]) {
    return SERVER_LSTM_RUBRICS[clean];
  }

  // Derive rubrics dynamically from candidate's unique 15-fact dataset
  const dataset = getStudentLstmDataset(clean);
  if (dataset && Array.isArray(dataset.facts) && dataset.facts.length > 0) {
    return dataset.facts.map((f) => {
      const words = f.verboseText.split(/\s+/);
      const keyWord =
        words.find(
          (w) =>
            /^[A-Z]{3,}$/.test(w) &&
            !["AND", "THE", "FOR", "NOT", "ALL", "BUT", "THIS", "WITH", "WAS", "ARE", "HAS", "HAD"].includes(w)
        ) || "KEYWORD";
      return {
        id: f.id,
        label: f.label || `Intel Item ${f.id}`,
        keyPhrases: [keyWord.toLowerCase()],
      };
    });
  }

  return SERVER_LSTM_RUBRICS["23IT143"] || [];
}
