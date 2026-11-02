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

// 15 Unique Target Entities for Each Student in the Roster (Metadata Only - Coordinates strictly Server-Side)
export const STUDENT_VAE_TARGETS: StudentVaeTarget[] = [
  {
    rollNumber: "23/CS/385",
    normalizedRoll: "23CS385",
    name: "Abyssal Biomechanical Leviathan Angler",
    description: "Deep-trench creature combining organic serpentine muscle with heavy titanium hydrostatic hull plating, abyssal depth pressure fins, and a blinding cyan bioluminescent lure.",
    fileName: "test_target_23cs385.jpg",
  },
  {
    rollNumber: "23/CS/429",
    normalizedRoll: "23CS429",
    name: "High-Altitude Solar Condor Glider",
    description: "Ultra-lightweight biomechanical raptor equipped with carbon-fiber feather airfoils, solar wing collector film, and high-altitude aerodynamic thermal sensors in clear skies.",
    fileName: "test_target_23cs429.jpg",
  },
  {
    rollNumber: "23/IT/41",
    normalizedRoll: "23IT41",
    name: "Sand-Dune Cyber-Scorpion Rover",
    description: "Desert scavenger arachnid with heavy titanium exoskeleton, articulated hydraulic stinger syringe, and dust-resistant tread joints navigating orange dune sand.",
    fileName: "test_target_23it41.jpg",
  },
  {
    rollNumber: "23/IT/44",
    normalizedRoll: "23IT44",
    name: "Zero-G Luminescent Bio-Orbiter",
    description: "Orbital biomechanical jellyfish with crystalline hydrostatic bell, fiber-optic trailing tentacles, and pulsing purple ionization glow for microgravity propulsion above Earth.",
    fileName: "test_target_23it44.jpg",
  },
  {
    rollNumber: "23/IT/143",
    normalizedRoll: "23IT143",
    name: "Rainy Neo-Tokyo Cyber-Crow",
    description: "Urban cybernetic scavenger bird with carbon-black composite wings, glowing amber camera iris, and wet chrome beak perched on high rain-swept powerlines.",
    fileName: "test_target_23it143.jpg",
  },
  {
    rollNumber: "23/IT/149",
    normalizedRoll: "23IT149",
    name: "Clockwork Alpine Mountain Ram",
    description: "High-altitude quadruped construct with spiraling brass horns, reinforced piston hooves, and exposed clockwork gears designed for sheer icy rock cliffs.",
    fileName: "test_target_23it149.jpg",
  },
  {
    rollNumber: "23/IT/163",
    normalizedRoll: "23IT163",
    name: "Subterranean Crystal-Shelled Mole",
    description: "Burrowing biomechanical creature with diamond-carbide digging claws and an iridescent carapace radiating vibrant green bioluminescent mineral glow deep underground.",
    fileName: "test_target_23it163.jpg",
  },
  {
    rollNumber: "23/IT/167",
    normalizedRoll: "23IT167",
    name: "Jungle Stealth Chameleon Drone",
    description: "Reptilian scouting bot with adaptive active camouflage scales, dual swiveling infrared optical turrets, and prehensile mechanical tail clinging to wet tree vines.",
    fileName: "test_target_23it167.jpg",
  },
  {
    rollNumber: "23/IT/178",
    normalizedRoll: "23IT178",
    name: "Arcane Sky-Whale Aerostat",
    description: "Colossal floating cetacean creature with dorsal gas bladders, ethereal translucent pectoral flippers, and shimmering turquoise mana runes across its belly in high clouds.",
    fileName: "test_target_23it178.jpg",
  },
  {
    rollNumber: "23/IT/180",
    normalizedRoll: "23IT180",
    name: "Glacial Cyber-Seal Explorer",
    description: "Sub-zero aquatic bio-robot with streamlined synthetic blubber casing, blue LED sonar whiskers, and heated titanium flipper joints diving under Antarctic ice shelves.",
    fileName: "test_target_23it180.jpg",
  },
  {
    rollNumber: "23/IT/206",
    normalizedRoll: "23IT206",
    name: "Shadow Katana Cyber-Mantis",
    description: "Lethal insectoid duel droid with twin plasma blade forelegs, high-speed reflexive servo joints, and electric-blue circuit engravings leaping between neon roofs.",
    fileName: "test_target_23it206.jpg",
  },
  {
    rollNumber: "23/IT/209",
    normalizedRoll: "23IT209",
    name: "Volcanic Magma-Salamander",
    description: "Obsidian-plated heavy crawler capable of swimming through liquid lava, equipped with thermal dissipation cooling gills and glowing orange incandescent veins.",
    fileName: "test_target_23it209.jpg",
  },
  {
    rollNumber: "23/ME/53",
    normalizedRoll: "23ME53",
    name: "Dieselpunk Lunar Beetle Lander",
    description: "Heavy rounded riveted brass chassis with six spring-loaded suspension legs, dome glass observation cockpit, and dual pneumatic gripping mandibles on lunar dust.",
    fileName: "test_target_23me53.jpg",
  },
  {
    rollNumber: "23/ME/281",
    normalizedRoll: "23ME281",
    name: "Bio-Synthetic Pollinator Dragonfly",
    description: "Micro-scavenger aerostat with solar membrane wings, floral nectar sensor proboscis, and natural green pigments designed for rooftop greenhouses.",
    fileName: "test_target_23me281.jpg",
  },
  {
    rollNumber: "23/SE/85",
    normalizedRoll: "23SE85",
    name: "Quantum Superconducting Falcon",
    description: "Cryogenic reconnaissance bird with gilded dilution-coil plumage, twin laser interferometer sensors, and sub-kelvin blue-violet quantum field shroud in deep space.",
    fileName: "test_target_23se85.jpg",
  },
];

export const DEFAULT_VAE_TARGET: StudentVaeTarget = {
  rollNumber: "DEFAULT",
  normalizedRoll: "DEFAULT",
  name: "Cyber-Hummingbird Drone Scout",
  description: "Aerial drone scout styled like a hummingbird, constructed from 80% polished chrome and white mecha plating with synthetic feathers and glowing neon-cyan plasma core.",
  fileName: "test_target.jpg",
};

export function getStudentVaeTarget(rollNumber: string): StudentVaeTarget {
  if (!rollNumber) return DEFAULT_VAE_TARGET;
  const clean = rollNumber.replace(/[\/\-\s]/g, "").toUpperCase();
  const found = STUDENT_VAE_TARGETS.find(
    (t) => t.normalizedRoll === clean || t.rollNumber.toUpperCase() === rollNumber.trim().toUpperCase()
  );
  return found || {
    ...DEFAULT_VAE_TARGET,
    rollNumber,
  };
}

// Retain legacy export for backward compatibility
export const TARGET_TEST_NODE = DEFAULT_VAE_TARGET;
