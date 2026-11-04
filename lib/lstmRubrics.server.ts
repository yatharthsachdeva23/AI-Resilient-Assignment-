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
  "23CS385": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "deep-trench",
        "Trench-9"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "Hadal Zone",
        "Mariana",
        "Hadal",
        "Zone"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "11:45 PM"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "High-pressure",
        "Chamber-3"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "7104"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "Dr. Aris",
        "Aris"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "Sonar-8",
        "Subsurface"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "Deep-Sub",
        "Deep-"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "amber beacon",
        "beacon"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "top-secret",
        "multi-month",
        "deep-trench",
        "Project Abyssal"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "Sector-F"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "28 logs",
        "28"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "Captain Reid",
        "Reid"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "iridescent green",
        "mineral crystal"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "Mayday-77"
      ]
    }
  ],
  "23CS429": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "Zephyr-4",
        "Skyport"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "high-altitude",
        "Cumulus Basin"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "06:20 AM",
        "Atmospheric"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "High-efficiency",
        "Hangar-9"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "3951"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "high-altitude",
        "Prof. Leila",
        "Leila"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "Ch-22"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "twin-rotor",
        "Skyship Aurora"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "violet flag",
        "flag"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "long-range",
        "Operation Zenith"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "zero-turbulence",
        "Corridor-B"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "33 entries",
        "33"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "Pilot Dante",
        "Dante"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "burnished copper",
        "copper surface"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "Alert-55"
      ]
    }
  ],
  "23IT41": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "six-wheel",
        "sand-crawler",
        "Dune-Runner",
        "Dune-"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "Oasis Mirage",
        "Oasis",
        "Mirage"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "01:40 PM",
        "Thermal"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "Heavy-duty",
        "Depot-5"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "re-keyed",
        "6289"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "Mechanic Tariq",
        "Tariq"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "Long-range",
        "high-frequency",
        "Freq-17"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "Crawler Titan",
        "Crawler",
        "Titan"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "yellow sash",
        "sash"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "sand-crawler",
        "Protocol Duststorm"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "hard-packed",
        "high-speed",
        "Ridge-K"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "19 manifests",
        "19"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "Scout Malik",
        "Malik"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "matte crimson",
        "crimson coating"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "Beacon-12"
      ]
    }
  ],
  "23IT44": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "Orbital-Hub",
        "Mission"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "Perigee",
        "Apex"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "08:15 AM"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "zero-gravity",
        "Module-C"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "4910"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "Botanist",
        "Elena"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "high-gain",
        "Comm-31"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "Capsule",
        "Orion"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "cyan badge",
        "badge"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "five-year",
        "Mission",
        "Photosynthetic"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "Zone-P",
        "Station"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "50 telemetry",
        "50"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "Overall",
        "Commander",
        "Zhang"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "gleaming silver",
        "silver finish"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "Distress-88"
      ]
    }
  ],
  "23IT143": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "Cipher-9",
        "Field",
        "Operative"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "Spree",
        "Berlin"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "03:15 AM",
        "Surveillance"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "high-yield",
        "Block-7"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "8492"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "Dr. Vance",
        "Vance"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "Ch-14",
        "Emergency"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "Train-4B"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "bright red scarf",
        "red scarf"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "long-range",
        "Blue Horizon"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "Zone-D",
        "Perimeter"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "solid-state",
        "42 files",
        "42"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "high-risk",
        "Tactical",
        "Agent",
        "Cross"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "matte gold",
        "lustrous matte gold"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "pre-authorized",
        "SOS-99"
      ]
    }
  ],
  "23IT149": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "twin-boiler",
        "Iron-Loco"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "Baikal",
        "Pass"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "high-pressure",
        "04:50 AM"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "Tender-2",
        "Reserve"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "9123"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "Engineer",
        "Ivan"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "Wire-7",
        "Telegraphic"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "Engine",
        "Vostok"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "white plume",
        "plume"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "Siberian",
        "Operation",
        "Blizzard"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "non-stop",
        "Track-M"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "16 records",
        "16"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "Conductor",
        "Boris"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "dark tungsten",
        "tungsten alloy"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "Siren-33"
      ]
    }
  ],
  "23IT163": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "Drill-Core",
        "Underground",
        "Drill-Core-8"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "Obsidian",
        "Cavern"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "10:30 PM"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "high-yield",
        "Shaft-4"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "5581"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "Geologist",
        "Mira"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "low-frequency",
        "leaky-feeder",
        "Radio-19"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "heavy-duty",
        "Hauler",
        "Colossus"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "green glow dye",
        "glow dye"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "Project",
        "Bedrock"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "Cavern-E",
        "Ultrasonic"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "24 seismic",
        "24"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "Overall",
        "Foreman",
        "Seth"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "raw amethyst",
        "amethyst"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "Evac-66"
      ]
    }
  ],
  "23IT167": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "eight-legged",
        "Spider-Recon"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "Canopy",
        "Ruins"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "05:45 AM",
        "Drone"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "carbon-fiber",
        "weather-sealed",
        "Outpost-6"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "2740",
        "PIN"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "Ecologist",
        "Silva"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "High-frequency",
        "Channel-9"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "rapid-response",
        "Drone",
        "Jaguar"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "emerald band",
        "reflective emerald band"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "Operation",
        "Canopy"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "Micro-drone",
        "Quadrant-J"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "38 footage",
        "38"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "Field",
        "Tracker",
        "Diego"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "mossy bronze",
        "bronze"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "Flare-44"
      ]
    }
  ],
  "23IT178": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "Sky-Citadel",
        "Sky-"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "Cloud",
        "Reach"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "07:10 PM"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "Tower-5",
        "Ancient"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "8301"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "anti-gravity",
        "Archmage Theron",
        "Theron"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "long-range",
        "Telepath-11"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "Skiff",
        "Falcon"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "azure ribbon",
        "ribbon"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "Ritual",
        "Aether"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "Bastion-X",
        "Arcane"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "21 scrolls",
        "21"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "Defense",
        "Guardian",
        "Cormac"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "gilded sapphire",
        "sapphire"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "Ward-90"
      ]
    }
  ],
  "23IT180": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "ice-sheet",
        "Glacier-Core"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "100-knot",
        "Vostok Trench"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "two-million",
        "year-old",
        "02:25 AM"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "High-torque",
        "Shelter-8"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "sub-zero",
        "1492"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "Glaciologist Nansen",
        "Nansen"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "ultra-high",
        "UHF-27"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "Snowcat",
        "Blizzard"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "orange parka",
        "parka"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "Expedition",
        "Polaris"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "Ice-penetrating",
        "Sector-S"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "47 samples",
        "47"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "Dr. Larsen",
        "Larsen"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "frosted cobalt",
        "cobalt hue"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "SOS-11"
      ]
    }
  ],
  "23IT206": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "Ronin-Mech",
        "Ronin-"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "Pagoda",
        "Bridge"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "high-frequency",
        "11:15 PM"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "Dojo-3",
        "Spare"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "7734"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "Sensei",
        "Kenji"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "Freq-40",
        "Encrypted"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "rapid-deployment",
        "Hover-Shuttle"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "black sash",
        "sash"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "Protocol",
        "Shogunate"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "Gate-H",
        "Infrared"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "29 blueprints",
        "29"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "Command",
        "Samurai",
        "Ren"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "crimson lacquer",
        "lacquer"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "Alarm-01"
      ]
    }
  ],
  "23IT209": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "Magma-Tap",
        "Geothermal"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "Caldera Rim",
        "Caldera",
        "Rim"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "high-pressure",
        "09:40 AM"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "Refinery-7",
        "Heavy"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "6652"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "Metallurgist",
        "Vulcan"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "high-gain",
        "Pipe-13"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "heat-resistant",
        "Transporter",
        "Magma"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "charred scarf",
        "fireproof charred scarf"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "maximum-output",
        "Project",
        "Inferno"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "Valve-V",
        "Plant"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "35 gauges",
        "35"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "On-site",
        "Inspector",
        "Kahn"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "scorched obsidian",
        "obsidian"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "Purge-99"
      ]
    }
  ],
  "23ME53": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "Lunar-Gantry",
        "Lunar"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "Tranquility",
        "Crater"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "04:05 PM",
        "Liquid"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "Hangar-1",
        "Spare"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "3820"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "trans-Earth",
        "Director Aldrin",
        "Aldrin"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "Ground-to",
        "VHF-08"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "balloon-tired",
        "Rover Apollo"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "silver patch",
        "retro-reflective silver patch"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "Mission",
        "Selenology"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "Trench-L",
        "Seismic"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "punch-card",
        "14 transcripts",
        "14"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "Chief",
        "Astronaut",
        "Gordon"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "brushed steel",
        "steel"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "Mayday-22"
      ]
    }
  ],
  "23ME281": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "Eden-High",
        "Rooftop"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "Metro Summit",
        "Metro",
        "Summit"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "12:50 PM"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "Greenhouse-2",
        "Salvaged"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "8014"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "Herbalist",
        "Maya"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "walkie-talkie",
        "CB-15"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "bicycle-powered",
        "Pulley-Crane"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "blue denim patch",
        "denim patch"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "mutual-aid",
        "Community Solaris"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "tin-blade",
        "Parapet-W"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "26 journals",
        "26"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "Perimeter",
        "Scavenger",
        "Jonas"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "rusted tin",
        "tin"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "Beacon-40"
      ]
    }
  ],
  "23SE85": [
    {
      "id": 1,
      "label": "Intel Item 1",
      "keyPhrases": [
        "deep-space",
        "Quantum-Core"
      ]
    },
    {
      "id": 2,
      "label": "Intel Item 2",
      "keyPhrases": [
        "Nebula Cluster",
        "Nebula",
        "Cluster"
      ]
    },
    {
      "id": 3,
      "label": "Intel Item 3",
      "keyPhrases": [
        "sub-kelvin",
        "03:30 AM"
      ]
    },
    {
      "id": 4,
      "label": "Intel Item 4",
      "keyPhrases": [
        "High-purity",
        "Bay-7"
      ]
    },
    {
      "id": 5,
      "label": "Intel Item 5",
      "keyPhrases": [
        "9901"
      ]
    },
    {
      "id": 6,
      "label": "Intel Item 6",
      "keyPhrases": [
        "Physicist Heisenberg",
        "Heisenberg"
      ]
    },
    {
      "id": 7,
      "label": "Intel Item 7",
      "keyPhrases": [
        "Microwave-12",
        "Direct"
      ]
    },
    {
      "id": 8,
      "label": "Intel Item 8",
      "keyPhrases": [
        "deep-space",
        "Probe",
        "Voyager"
      ]
    },
    {
      "id": 9,
      "label": "Intel Item 9",
      "keyPhrases": [
        "violet cable wrap",
        "cable wrap"
      ]
    },
    {
      "id": 10,
      "label": "Intel Item 10",
      "keyPhrases": [
        "Protocol Entanglement",
        "Protocol",
        "Entanglement"
      ]
    },
    {
      "id": 11,
      "label": "Intel Item 11",
      "keyPhrases": [
        "Manifold-Q",
        "Telemetry"
      ]
    },
    {
      "id": 12,
      "label": "Intel Item 12",
      "keyPhrases": [
        "64 states",
        "64"
      ]
    },
    {
      "id": 13,
      "label": "Intel Item 13",
      "keyPhrases": [
        "Operator Dirac",
        "Dirac"
      ]
    },
    {
      "id": 14,
      "label": "Intel Item 14",
      "keyPhrases": [
        "palladium gold",
        "gold"
      ]
    },
    {
      "id": 15,
      "label": "Intel Item 15",
      "keyPhrases": [
        "Reboot-88"
      ]
    }
  ]
};

export function getServerLstmRubrics(rollNumber: string): ServerFactRubric[] {
  if (!rollNumber) return SERVER_LSTM_RUBRICS["23IT143"] || [];
  const clean = rollNumber.replace(/[/\-\s]/g, "").toUpperCase();
  return SERVER_LSTM_RUBRICS[clean] || SERVER_LSTM_RUBRICS["23IT143"] || [];
}
