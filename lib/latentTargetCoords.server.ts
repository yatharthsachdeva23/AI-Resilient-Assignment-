/**
 * Server-Side Ground Truth Coordinates for DTU IT429 VAE Latent Space Evaluation.
 * This file is STRICTLY SERVER-ONLY.
 * NEVER import this file into any 'use client' component or client-accessible bundle!
 */

export interface VaeTargetCoord {
  x: number;
  y: number;
  z: number;
}

export const SERVER_VAE_TARGET_COORDS: Record<string, VaeTargetCoord> = {
  // 15 Official DTU Students
  "SET01": { x: 7.8, y: 1.2, z: 8.5 },
  "SET02": { x: 6.5, y: 9.4, z: 4.2 },
  "SET03":  { x: 8.8, y: 4.5, z: 3.0 },
  "SET04":  { x: 4.2, y: 8.6, z: 9.2 },
  "SET05": { x: 7.2, y: 7.8, z: 6.5 },
  "SET06": { x: 8.2, y: 8.2, z: 2.8 },
  "SET07": { x: 3.5, y: 2.0, z: 8.8 },
  "SET08": { x: 6.0, y: 5.2, z: 5.5 },
  "SET09": { x: 2.8, y: 8.8, z: 7.8 },
  "SET10": { x: 5.5, y: 1.8, z: 6.2 },
  "SET11": { x: 9.1, y: 6.2, z: 8.0 },
  "SET12": { x: 4.0, y: 2.5, z: 9.5 },
  "SET13":  { x: 3.2, y: 7.0, z: 1.5 },
  "SET14": { x: 8.0, y: 3.0, z: 5.0 },
  "SET15":  { x: 1.5, y: 6.5, z: 9.0 },

  // 3 Dedicated Testing Accounts
  "SET16": { x: 5.0, y: 5.0, z: 5.0 },
  "SET17": { x: 2.0, y: 8.0, z: 3.0 },
  "SET18": { x: 8.0, y: 2.0, z: 7.0 },
};

export function getServerVaeTargetCoord(rollNumber: string): VaeTargetCoord {
  const clean = rollNumber.trim().toUpperCase().replace(/[\/\s-]/g, "");
  if (SERVER_VAE_TARGET_COORDS[clean]) {
    return SERVER_VAE_TARGET_COORDS[clean];
  }
  // Deterministic fallback based on roll string hash
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash << 5) - hash + clean.charCodeAt(i);
    hash |= 0;
  }
  const x = parseFloat((Math.abs(hash % 90) / 10 + 0.5).toFixed(1));
  const y = parseFloat((Math.abs((hash >> 3) % 90) / 10 + 0.5).toFixed(1));
  const z = parseFloat((Math.abs((hash >> 6) % 90) / 10 + 0.5).toFixed(1));
  return { x, y, z };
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

export const STUDENT_VAE_TARGETS: StudentVaeTarget[] = [
  {
    rollNumber: "SET-01",
    normalizedRoll: "SET01",
    name: "Abyssal Biomechanical Leviathan Angler",
    description: "Deep-trench creature combining organic serpentine muscle with heavy titanium hydrostatic hull plating, abyssal depth pressure fins, and a blinding cyan bioluminescent lure.",
    fileName: "test_target_set01.jpg",
  },
  {
    rollNumber: "SET-02",
    normalizedRoll: "SET02",
    name: "High-Altitude Solar Condor Glider",
    description: "Ultra-lightweight biomechanical raptor equipped with carbon-fiber feather airfoils, solar wing collector film, and high-altitude aerodynamic thermal sensors in clear skies.",
    fileName: "test_target_set02.jpg",
  },
  {
    rollNumber: "SET-03",
    normalizedRoll: "SET03",
    name: "Sand-Dune Cyber-Scorpion Rover",
    description: "Desert scavenger arachnid with heavy titanium exoskeleton, articulated hydraulic stinger syringe, and dust-resistant tread joints navigating orange dune sand.",
    fileName: "test_target_set03.jpg",
  },
  {
    rollNumber: "SET-04",
    normalizedRoll: "SET04",
    name: "Zero-G Luminescent Bio-Orbiter",
    description: "Orbital biomechanical jellyfish with crystalline hydrostatic bell, fiber-optic trailing tentacles, and pulsing purple ionization glow for microgravity propulsion above Earth.",
    fileName: "test_target_set04.jpg",
  },
  {
    rollNumber: "SET-05",
    normalizedRoll: "SET05",
    name: "Rainy Neo-Tokyo Cyber-Crow",
    description: "Urban cybernetic scavenger bird with carbon-black composite wings, glowing amber camera iris, and wet chrome beak perched on high rain-swept powerlines.",
    fileName: "test_target_set05.jpg",
  },
  {
    rollNumber: "SET-06",
    normalizedRoll: "SET06",
    name: "Clockwork Alpine Mountain Ram",
    description: "High-altitude quadruped construct with spiraling brass horns, reinforced piston hooves, and exposed clockwork gears designed for sheer icy rock cliffs.",
    fileName: "test_target_set06.jpg",
  },
  {
    rollNumber: "SET-07",
    normalizedRoll: "SET07",
    name: "Subterranean Crystal-Shelled Mole",
    description: "Underground excavator quadruped featuring interlocking obsidian and amethyst carapace plates, carbide-tipped digging claws, and infrared vision vibrissae.",
    fileName: "test_target_set07.jpg",
  },
  {
    rollNumber: "SET-08",
    normalizedRoll: "SET08",
    name: "Bioluminescent Abyssal Manta Drone",
    description: "Deep-ocean reconnaissance drone styled after a manta ray, featuring flexible carbon-fiber pectoral wings, blue electroluminescent edge strips, and sonar domes.",
    fileName: "test_target_set08.jpg",
  },
  {
    rollNumber: "SET-09",
    normalizedRoll: "SET09",
    name: "Arcane Sky-Whale Aerostat",
    description: "Majestic aerial creature combining whale-like gasbag fuselage, brass navigational gondola suspended below, and delicate glowing vapor trails drifting behind dorsal fins.",
    fileName: "test_target_set09.jpg",
  },
  {
    rollNumber: "SET-10",
    normalizedRoll: "SET10",
    name: "Cybernetic Rainforest Chameleon Sentinel",
    description: "Arboreal reconnaissance reptile with active polygonal metamaterial camouflage scales, independent laser-rangefinder turret eyes, and prehensile magnetic tail.",
    fileName: "test_target_set10.jpg",
  },
  {
    rollNumber: "SET-11",
    normalizedRoll: "SET11",
    name: "Obsidian Volcanic Salamander",
    description: "Heavy magma-resistant construct with basalt stone armor plates, glowing orange geothermal venting conduits along its spine, and reinforced heat-shielding claws.",
    fileName: "test_target_set11.jpg",
  },
  {
    rollNumber: "SET-12",
    normalizedRoll: "SET12",
    name: "High-Speed Maglev Cheetah Courier",
    description: "Aerodynamic lightweight quadruped construct with magnetic suspension spine articulation, aerodynamic fairing plates, and cyan induction thruster vents.",
    fileName: "test_target_set12.jpg",
  },
  {
    rollNumber: "SET-13",
    normalizedRoll: "SET13",
    name: "Armored Steampunk Rhino Locomotive",
    description: "Industrial biomechanical quadruped resembling a rhinoceros, featuring riveted cast-iron boiler armor, twin exhaust smoke stacks venting steam, and a brass battering horn.",
    fileName: "test_target_set13.jpg",
  },
  {
    rollNumber: "SET-14",
    normalizedRoll: "SET14",
    name: "Atmospheric Cloud-Skimmer Ray",
    description: "High-altitude glider drone styled like an ethereal stingray, with translucent polymer solar membrane wings, twin micro-turbofans, and trailing ionized vapor filaments.",
    fileName: "test_target_set14.jpg",
  },
  {
    rollNumber: "SET-15",
    normalizedRoll: "SET15",
    name: "Cryogenic Quantum Snow-Owl",
    description: "Nocturnal silent avian sentinel constructed from matte white ceramic alloy, cryo-cooled quantum sensor cowl, and midnight-blue holographic scanning eyes.",
    fileName: "test_target_set15.jpg",
  },

  // 3 Dedicated Testing Accounts (Candidates 1, 2, 3)
  {
    rollNumber: "SET-16",
    normalizedRoll: "SET16",
    name: "Solar-Powered Cyber-Eagle Test Construct",
    description: "Test avian sentinel crafted from photovoltaic gold-coated solar feathers, carbon-composite beak, and dual high-definition visual telemetry cameras.",
    fileName: "test_target_test01.jpg",
  },
  {
    rollNumber: "SET-17",
    normalizedRoll: "SET17",
    name: "Deep-Trench Nautilus Hydro-Drone Test Construct",
    description: "Pressure-hardened spiral shell reconnaissance vehicle featuring reinforced acrylic dome, fiber-optic tentacle sensors, and turquoise luminescent ballast.",
    fileName: "test_target_test02.jpg",
  },
  {
    rollNumber: "SET-18",
    normalizedRoll: "SET18",
    name: "Desert Dune Cyber-Fox Test Construct",
    description: "Agile sand-running quadruped construct featuring dust-sealed titanium leg actuators, parabolic acoustic radar ears, and copper heat dissipation brush tail.",
    fileName: "test_target_test03.jpg",
  },
];

// Expanded catalog of distinct VAE latent target archetypes for universal candidate assignment
export const ADDITIONAL_VAE_TARGET_ARCHETYPES = [
  {
    name: "Bioluminescent Abyssal Kraken Automaton",
    description: "Deep-ocean cephalopod construct crafted from pressure-hardened titanium plates, articulated carbon-fiber tentacles, and pulsing turquoise bioluminescent fluid chambers.",
  },
  {
    name: "Martian Sub-Regolith Cyber-Scarab",
    description: "Heavy subterranean burrower featuring obsidian ceramic plating, diamond-tipped grinding mandibles, and amber infrared vision sensors for tunnel navigation.",
  },
  {
    name: "Cryo-Titan Armored Polar Centurion",
    description: "Arctic bipedal reconnaissance walker with frost-resistant ceramic armor, dual shoulder-mounted blizzard searchlights, and heavy pneumatic ice-cleat feet.",
  },
  {
    name: "Stratospheric Solar-Condor Glider",
    description: "High-altitude avian drone with flexible photovoltaic feather film wings, lightweight beryllium beak cowl, and dual thermal updraft telemetry sensors.",
  },
  {
    name: "Volcanic Magma-Diver Salamander Drone",
    description: "Amphibious crawler designed for molten lava exploration, constructed from heat-absorbing basalt alloy tiles and glowing orange thermite eye sensors.",
  },
  {
    name: "Zero-G Luminescent Ion-Medusa",
    description: "Orbital biomechanical organism featuring a translucent aerogel hydrostatic bell, fiber-optic trailing tentacles, and pulsing ultraviolet ionization rings.",
  },
  {
    name: "Steampunk Clockwork Nautilus Submersible",
    description: "Riveted brass and copper hydrostatic submarine with circular quartz viewports, dual bronze propulsion screws, and exposed clockwork gear assemblies.",
  },
  {
    name: "Titan Hydrocarbon Dune-Stalker Rover",
    description: "Quadruped planetary scout with methane-sealed actuator joints, parabolic atmospheric radio ears, and insulated cryogenic sample containment bay.",
  },
  {
    name: "High-Altitude Apex Falcon Interceptor",
    description: "Sleek cobalt-blue aerodynamic raptor construct with articulated supersonic wing surfaces and telescopic red laser targeting optics.",
  },
  {
    name: "Subterranean Obsidian Chitin Burrower",
    description: "Multi-segmented armored arthropod construct with glossy volcanic glass carapaces and vibrating acoustic resonance drill whiskers.",
  },
  {
    name: "Deep-Sea Pelagic Viperfish Recon Drone",
    description: "Abyssal deep-trench exploratory drone featuring hinged needle-toothed jaws, articulated pectoral hydro-foils, and a glowing green dorsal lure antenna.",
  },
  {
    name: "Bio-Synthetic Jungle Mantis Automaton",
    description: "Arboreal predator construct engineered with emerald-green carbon-chitin plating, serrated hydraulic raptorial forearms, and multifaceted compound optical cameras.",
  },
  {
    name: "Asteroid Surface Regolith Crawler",
    description: "Low-gravity hexapod with magnetic footpads, dual robotic manipulator claws, and solar-recharging gold-foil dorsal shell.",
  },
  {
    name: "Solarpunk Iridescent Dragonfly Aerostat",
    description: "Delicate aerial bio-drone with four independently flapping translucent holographic wings, polished copper fuselage, and miniature solar nectar battery.",
  },
  {
    name: "Cryogenic Aurora Owl Sentinel",
    description: "Silent nocturnal surveyor constructed from matte white ceramic alloy, cryo-cooled quantum sensor cowl, and midnight-blue holographic scanning eyes.",
  },
  {
    name: "Coral-Reef Hydro-Morph Bio-Ray",
    description: "Ethereal undulating manta construct with flexible marine-silicone wings, turquoise fiber-optic sensor margins, and an electric magnetic propulsion keel.",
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
  if (found) return found;

  // Deterministically generate a unique target construct for any student roll number!
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash << 5) - hash + clean.charCodeAt(i);
    hash |= 0;
  }
  const seed = Math.abs(hash);
  const archetypeIdx = seed % ADDITIONAL_VAE_TARGET_ARCHETYPES.length;
  const archetype = ADDITIONAL_VAE_TARGET_ARCHETYPES[archetypeIdx];
  const sector = ((seed % 9) + 1).toString().padStart(2, "0");

  return {
    rollNumber,
    normalizedRoll: clean,
    name: `${archetype.name} (Mod-0${sector})`,
    description: `${archetype.description} Calibrated for candidate ${rollNumber} in latent space quadrant ${sector}.`,
    fileName: `test_target_${clean.toLowerCase()}.jpg`,
  };
}
