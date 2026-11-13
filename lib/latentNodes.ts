export interface LatentNode {
  id: number;
  fileName: string;
  x: number; // 0 (Biological) -> 10 (Cybernetic/Mecha)
  y: number; // 0 (Aquatic) -> 5 (Terrestrial) -> 10 (Aerial)
  z: number; // 0 (Matte Camouflage) -> 10 (Bioluminescent/Plasma Neon)
  name: string;
  category: string;
  description: string;
}

export interface StudentVaeTarget {
  rollNumber: string;
  normalizedRoll: string;
  name: string;
  description: string;
  fileName: string;
  devCalibrationAnchor?: { x: number; y: number; z: number };
  devCalibrationAnchors?: Array<{ x: number; y: number; z: number }>;
}

export const LATENT_SAMPLE_NODES: LatentNode[] = [
  {
    id: 1,
    fileName: "sample_01.jpg",
    x: 0,
    y: 0,
    z: 0,
    name: "Pacific Octopus",
    category: "Biological Aquatic Matte",
    description: "Giant Pacific octopus in murky ocean water, natural brown/beige, matte lighting.",
  },
  {
    id: 2,
    fileName: "sample_02.jpg",
    x: 0,
    y: 0,
    z: 10,
    name: "Abyssal Jellyfish",
    category: "Biological Aquatic Bioluminescent",
    description: "Deep-sea jellyfish pulsing with brilliant neon cyan & magenta bioluminescence.",
  },
  {
    id: 3,
    fileName: "sample_03.jpg",
    x: 0,
    y: 5,
    z: 0,
    name: "Bengal Tiger",
    category: "Biological Terrestrial Matte",
    description: "Bengal tiger walking through dense jungle foliage, natural orange/black fur, zero tech.",
  },
  {
    id: 4,
    fileName: "sample_04.jpg",
    x: 0,
    y: 5,
    z: 10,
    name: "Runed Forest Stag",
    category: "Biological Terrestrial Bioluminescent",
    description: "Mystical horned forest stag with glowing neon emerald bioluminescent runes and vines.",
  },
  {
    id: 5,
    fileName: "sample_05.jpg",
    x: 0,
    y: 10,
    z: 0,
    name: "Golden Eagle",
    category: "Biological Aerial Matte",
    description: "Majestic golden eagle soaring against overcast grey clouds, natural feathers, matte.",
  },
  {
    id: 6,
    fileName: "sample_06.jpg",
    x: 0,
    y: 10,
    z: 10,
    name: "Plasma Phoenix Bird",
    category: "Biological Aerial Bioluminescent",
    description: "Mythical bird of pure blinding magenta and gold plasma flames against a dark night sky.",
  },
  {
    id: 7,
    fileName: "sample_07.jpg",
    x: 10,
    y: 0,
    z: 0,
    name: "Industrial Bathyscaphe",
    category: "Mecha Aquatic Matte",
    description: "Heavy-duty steel deep-sea submersible, riveted grey plating, dull tungsten beam.",
  },
  {
    id: 8,
    fileName: "sample_08.jpg",
    x: 10,
    y: 0,
    z: 10,
    name: "Cyber-Manta Submarine",
    category: "Mecha Aquatic Bioluminescent",
    description: "Stealth mechanical manta ray drone underwater with glowing neon cyan edge lighting.",
  },
  {
    id: 9,
    fileName: "sample_09.jpg",
    x: 10,
    y: 5,
    z: 0,
    name: "Desert Excavator Mech",
    category: "Mecha Terrestrial Matte",
    description: "Four-legged heavy industrial excavator walker in desert dust, matte yellow paint.",
  },
  {
    id: 10,
    fileName: "sample_10.jpg",
    x: 10,
    y: 5,
    z: 10,
    name: "Cyberpunk Quadruped Droid",
    category: "Mecha Terrestrial Bioluminescent",
    description: "Sleek obsidian quadruped robot running through rain, glowing neon violet accents.",
  },
  {
    id: 11,
    fileName: "sample_11.jpg",
    x: 10,
    y: 10,
    z: 0,
    name: "Stealth Recon Jet",
    category: "Mecha Aerial Matte",
    description: "Angular matte-black stealth aircraft cruising above cloud layer, zero lights.",
  },
  {
    id: 12,
    fileName: "sample_12.jpg",
    x: 10,
    y: 10,
    z: 10,
    name: "Neon Valkyrie Drone",
    category: "Mecha Aerial Bioluminescent",
    description: "High-speed supersonic drone with brilliant laser wingtrails and blazing blue ion thrust.",
  },
  {
    id: 13,
    fileName: "sample_13.jpg",
    x: 5,
    y: 5,
    z: 5,
    name: "Cyborg Timber Wolf",
    category: "Hybrid Terrestrial Mid-Glow",
    description: "Half-organic gray wolf with titanium cybernetic jaw, chrome shoulder plate, amber eye.",
  },
  {
    id: 14,
    fileName: "sample_14.jpg",
    x: 2,
    y: 8,
    z: 3,
    name: "Spotted Barn Owl",
    category: "Biological Aerial Low-Glow",
    description: "Soft feathered barn owl perched on branch in twilight, natural brown and white plumage.",
  },
  {
    id: 15,
    fileName: "sample_15.jpg",
    x: 8,
    y: 2,
    z: 7,
    name: "Hydro-Mechanical Eel",
    category: "Mecha Aquatic Mid-Glow",
    description: "Articulated segmented copper eel robot swimming through murky coral, glowing green sensors.",
  },
  {
    id: 16,
    fileName: "sample_16.jpg",
    x: 3,
    y: 1,
    z: 2,
    name: "Galapagos Marine Iguana",
    category: "Biological Semi-Aquatic Matte",
    description: "Salt-crusted marine iguana on volcanic black rock with sea spray, natural dark scales.",
  },
  {
    id: 17,
    fileName: "sample_17.jpg",
    x: 7,
    y: 9,
    z: 8,
    name: "Laser Osprey Falcon",
    category: "Mecha Aerial Bioluminescent",
    description: "Cybernetic raptor swooping through rain, carbon feathers, glowing ruby targeter eye.",
  },
  {
    id: 18,
    fileName: "sample_18.jpg",
    x: 1,
    y: 6,
    z: 8,
    name: "Luminescent Tree Viper",
    category: "Biological Terrestrial High-Glow",
    description: "Emerald green tree viper coiled on mossy vine with glowing yellow-green lateral stripes.",
  },
  {
    id: 19,
    fileName: "sample_19.jpg",
    x: 9,
    y: 4,
    z: 2,
    name: "Armored Combat Gorilla",
    category: "Mecha Terrestrial Matte",
    description: "Heavy bipedal ape chassis with riveted steel torso plates and dull military olive drab.",
  },
  {
    id: 20,
    fileName: "sample_20.jpg",
    x: 4,
    y: 0,
    z: 6,
    name: "Bioluminescent Stingray",
    category: "Biological Aquatic High-Glow",
    description: "Giant pelagic stingray gliding across ocean floor with pulsing cyan spots along wings.",
  },
  {
    id: 21,
    fileName: "sample_21.jpg",
    x: 6,
    y: 7,
    z: 4,
    name: "Clockwork Dragonfly",
    category: "Hybrid Aerial Mid-Glow",
    description: "Delicate brass dragonfly with filigree gearwork abdomen and subtle amber prism wings.",
  },
  {
    id: 22,
    fileName: "sample_22.jpg",
    x: 2,
    y: 3,
    z: 9,
    name: "Crystal Cavern Crab",
    category: "Biological Sub-Aquatic Bioluminescent",
    description: "Deep cave crab with translucent exoskeleton encrusted with glowing violet amethyst geodes.",
  },
  {
    id: 23,
    fileName: "sample_23.jpg",
    x: 8,
    y: 6,
    z: 9,
    name: "Cyber-Cheetah Prowler",
    category: "Mecha Terrestrial High-Glow",
    description: "Hyper-speed carbon feline droid sprinting with glowing turquoise energy circuit conduits.",
  },
  {
    id: 24,
    fileName: "sample_24.jpg",
    x: 9,
    y: 9,
    z: 1,
    name: "High-Altitude Glider Drone",
    category: "Mecha Aerial Low-Glow",
    description: "Aerodynamic carbon-grey drone scout with silver landing gear, clear blue sky.",
  },
  {
    id: 25,
    fileName: "sample_25.jpg",
    x: 5,
    y: 2,
    z: 5,
    name: "Bio-Ocular Treefrog",
    category: "Biomechanical Semi-Aquatic Balanced",
    description: "Bio-mechanical frog with natural green skin and chrome amber optical implant.",
  },
];

// Student Vae Targets have been moved strictly server-side into lib/latentTargetCoords.server.ts
// to eliminate sensitive coordinates/targets from client-side bundles.
export interface StudentVaeTarget {
  rollNumber: string;
  normalizedRoll: string;
  name: string;
  description: string;
  fileName: string;
  devCalibrationAnchor?: { x: number; y: number; z: number };
  devCalibrationAnchors?: Array<{ x: number; y: number; z: number }>;
}
