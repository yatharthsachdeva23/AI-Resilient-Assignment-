export interface VerboseStoryFact {
  id: number;
  label: string;
  verboseText: string;
}

export interface StudentLstmDataset {
  rollNumber: string;
  normalizedRoll: string;
  themeTitle: string;
  facts: VerboseStoryFact[];
}

// 15 Distinct Datasets, each having 15 Unique Verbose Intel Situations & Unique Keywords
export const ROSTER_LSTM_DATASETS: StudentLstmDataset[] = [
  // 1. SATYAM BIRLA (23/CS/385) - Deep-Sea Mariana Trench Expedition
  {
    rollNumber: "23/CS/385",
    normalizedRoll: "23CS385",
    themeTitle: "Hadal Trench Deep-Submersible Telemetry Log",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "Submersible telemetry confirmed that the primary deep-trench robotic bathyscaphe has been assigned official acoustic callsign Trench-9 for navigation." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to high undersea tectonic activity along the Mariana fault, the emergency rendezvous point was moved strictly to the Hadal Zone depths." },
      { id: 3, label: "Intel Item 3", verboseText: "Sonar scanning records confirm the volcanic hydrothermal vent sampling operation will commence at precisely 11:45 PM before current reversal." },
      { id: 4, label: "Intel Item 4", verboseText: "High-pressure titanium core drill heads and hydraulic cutters have been secured inside watertight airlock Chamber-3 on the lower hull." },
      { id: 5, label: "Intel Item 5", verboseText: "The electronic keypad authentication passkey to unlock the deep volcanic sample freezer was reset by marine security to passcode 7104." },
      { id: 6, label: "Intel Item 6", verboseText: "The classified abyssal oceanography study on chemosynthetic bacteria was authored under strict naval NDA by lead scientist Dr. Aris." },
      { id: 7, label: "Intel Item 7", verboseText: "Subsurface emergency communication with the surface support vessel must exclusively broadcast across ultrasonic frequency Sonar-8 to prevent signal loss." },
      { id: 8, label: "Intel Item 8", verboseText: "The heavy secondary lithium battery backup module was transferred aboard the automated unmanned transport vessel Deep-Sub-1 yesterday morning." },
      { id: 9, label: "Intel Item 9", verboseText: "To assist robotic recovery arms during zero-visibility sediment storms, divers must deploy a high-intensity flashing amber beacon on the sea floor." },
      { id: 10, label: "Intel Item 10", verboseText: "The top-secret multi-month deep-trench geological mapping initiative has been officially registered under codename Project Abyssal by the naval ministry." },
      { id: 11, label: "Intel Item 11", verboseText: "Automated bathymetric sensors confirmed the secondary seismic seismograph station has been anchored securely inside the perimeter of Sector-F." },
      { id: 12, label: "Intel Item 12", verboseText: "The black box flight recorder recovered from the underwater glider contained exactly 28 logs chronicling oceanic water temperature fluctuations." },
      { id: 13, label: "Intel Item 13", verboseText: "Operational command and piloting responsibilities for the perilous trench descent mission have been entrusted to expedition leader Captain Reid." },
      { id: 14, label: "Intel Item 14", verboseText: "The newly discovered deep-sea geothermal mineral crystal specimen glows under ultraviolet inspection with a distinct iridescent green hue." },
      { id: 15, label: "Intel Item 15", verboseText: "In the catastrophic event of a hull breach or electrical blackout, all crew members are authorized to broadcast emergency acoustic distress code Mayday-77." },
    ],
  },

  // 2. SYED KAIF ANOWAR (23/CS/429) - Solarpunk Stratospheric Aerostat
  {
    rollNumber: "23/CS/429",
    normalizedRoll: "23CS429",
    themeTitle: "Stratospheric Botanical Airship Flight Dispatch",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "Skyport air traffic control confirmed that the lead solar botanical airship has officially received the tactical flight designation Zephyr-4." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to high-altitude jetstream crosswinds over the mountain range, the primary aerial refueling dock has been relocated to Cumulus Basin." },
      { id: 3, label: "Intel Item 3", verboseText: "Atmospheric sensor calibration and helium ballast balance checks will be conducted precisely at 06:20 AM before dawn thermal expansion." },
      { id: 4, label: "Intel Item 4", verboseText: "High-efficiency photovoltaic replacement cells and glass greenhouse panels have been delivered to aerostat repair Hangar-9 on the upper deck." },
      { id: 5, label: "Intel Item 5", verboseText: "The electronic keypad combination to enter the pressurized botanical seed vault was officially reset by security to passkey 3951." },
      { id: 6, label: "Intel Item 6", verboseText: "The comprehensive ecological report regarding high-altitude cloud flora cultivation was authored by chief researcher Prof. Leila." },
      { id: 7, label: "Intel Item 7", verboseText: "All shortwave navigational broadcasts with approaching airships must be tuned strictly to encrypted sky channel Ch-22 to avoid ground interference." },
      { id: 8, label: "Intel Item 8", verboseText: "The vital shipment of nutrient hydroponic solution was loaded onto the heavy twin-rotor cargo carrier Skyship Aurora early this morning." },
      { id: 9, label: "Intel Item 9", verboseText: "During formation flight through dense clouds, the flagship vessel will identify its position using a prominent trailing violet flag from the stern." },
      { id: 10, label: "Intel Item 10", verboseText: "The long-range environmental ozone layer monitoring expedition has been formally registered under aeronautical name Operation Zenith." },
      { id: 11, label: "Intel Item 11", verboseText: "Meteorological radar confirmed that optimal zero-turbulence cruising conditions have stabilized within the airspace boundaries of Corridor-B." },
      { id: 12, label: "Intel Item 12", verboseText: "The encrypted digital barometer recorder located inside the control gondola stored exactly 33 entries of pressure differential readings." },
      { id: 13, label: "Intel Item 13", verboseText: "Master helm control and navigational steering through the thunderhead cloud corridor has been designated to veteran aerostat Pilot Dante." },
      { id: 14, label: "Intel Item 14", verboseText: "The vintage steam-release safety valve fitted onto the auxiliary boiler features an unmistakable polished burnished copper surface polish." },
      { id: 15, label: "Intel Item 15", verboseText: "Should the airship experience catastrophic gasbag puncture or engine stall, the radio operator must immediately broadcast beacon Alert-55." },
    ],
  },

  // 3. AYUSH SURANA (23/IT/41) - Sahara Cyber-Nomad Crawler Caravan
  {
    rollNumber: "23/IT/41",
    normalizedRoll: "23IT41",
    themeTitle: "Great Erg Sand-Crawler Expedition Recon Log",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "Nomad convoy central dispatch confirmed the lead six-wheel sand-crawler vehicle has been designated under the tactical radio handle Dune-Runner." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to unpredictable shifting sands along the western salt flat, the secondary water refueling post was established at Oasis Mirage." },
      { id: 3, label: "Intel Item 3", verboseText: "Thermal scouts reported that the convoy departure across the scorching dunes will initiate precisely at 01:40 PM as winds drop." },
      { id: 4, label: "Intel Item 4", verboseText: "Heavy-duty desert suspension shock absorbers and replacement drive sprockets are stored in armored cargo container Depot-5 on the rear flatbed." },
      { id: 5, label: "Intel Item 5", verboseText: "The mechanical combination lock on the reinforced water distillation chamber has been re-keyed by logistics to numerical code 6289." },
      { id: 6, label: "Intel Item 6", verboseText: "The detailed solar crawler engine maintenance blueprints were drawn and signed off by senior mechanical engineer Mechanic Tariq." },
      { id: 7, label: "Intel Item 7", verboseText: "Long-range desert radio transmissions between roving scavenger buggies must broadcast exclusively on high-frequency band Freq-17." },
      { id: 8, label: "Intel Item 8", verboseText: "The heavy fuel oil tanker carrying synthetic diesel reserves for the mobile generators was assigned to the massive hauler Crawler Titan." },
      { id: 9, label: "Intel Item 9", verboseText: "To distinguish allied scouts during severe dust storms, all ground scavengers are required to wear a high-contrast yellow sash over their cloaks." },
      { id: 10, label: "Intel Item 10", verboseText: "The urgent desert survival and sand-crawler crossing initiative has been logged in tribal records under the banner Protocol Duststorm." },
      { id: 11, label: "Intel Item 11", verboseText: "Satellite thermal imagery verified that an extensive patch of firm hard-packed rock suitable for high-speed travel lies along Ridge-K." },
      { id: 12, label: "Intel Item 12", verboseText: "The digital odometer computer inside the crawler cab logged and confirmed exactly 19 manifests of salvaged electronic hardware." },
      { id: 13, label: "Intel Item 13", verboseText: "Lead route navigation and scout team vanguard leadership for crossing the shifting sand dunes has been assigned to veteran tracker Scout Malik." },
      { id: 14, label: "Intel Item 14", verboseText: "The protective dust shroud fitted over the crawler air-intake turbine is painted with a distinct heat-resistant matte crimson coating." },
      { id: 15, label: "Intel Item 15", verboseText: "In the event of complete crawler engine breakdown amidst a violent sandstorm, field crew must fire emergency flare beacon Beacon-12." },
    ],
  },

  // 4. BIPUL KUMAR (23/IT/44) - Orbital Zero-G Biosphere Satellite
  {
    rollNumber: "23/IT/44",
    normalizedRoll: "23IT44",
    themeTitle: "Zero-Gravity Biosphere Orbital Telemetry Stream",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "Mission control confirmed that the automated orbital hydroponic research facility has been assigned the radio designation Orbital-Hub." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to space debris tracking warnings, the station orbit adjustment maneuver will align its trajectory above Perigee Apex." },
      { id: 3, label: "Intel Item 3", verboseText: "The external spacewalk for repairing the solar panel gimbal motor is scheduled to begin at precisely 08:15 AM station time." },
      { id: 4, label: "Intel Item 4", verboseText: "Spare zero-gravity nutrient fluid bags and atmospheric scrubbers have been restocked in pressurized storage Module-C." },
      { id: 5, label: "Intel Item 5", verboseText: "The airlock electronic digital keypad passcode granting access to the central hydroponic dome was changed to passkey 4910." },
      { id: 6, label: "Intel Item 6", verboseText: "The published research paper detailing plant phototropism in microgravity was authored by chief space botanist Botanist Elena." },
      { id: 7, label: "Intel Item 7", verboseText: "Direct telemetry uplinks to ground ground station antennas in Darmstadt must exclusively utilize high-gain microwave link Comm-31." },
      { id: 8, label: "Intel Item 8", verboseText: "The automated resupply cargo capsule carrying fresh experimental crop seeds successfully docked as Capsule Orion this morning." },
      { id: 9, label: "Intel Item 9", verboseText: "Astronauts conducting EVA maintenance outside the habitat must attach a high-visibility cyan badge to their right shoulder." },
      { id: 10, label: "Intel Item 10", verboseText: "The five-year international agricultural orbital sustainability experiment has been recorded as Mission Photosynthetic." },
      { id: 11, label: "Intel Item 11", verboseText: "Station environmental telemetry confirmed that optimal artificial atmospheric oxygen production is occurring in Zone-P." },
      { id: 12, label: "Intel Item 12", verboseText: "The station main computer terminal logged and archived exactly 50 telemetry files measuring soil nutrient absorption rates." },
      { id: 13, label: "Intel Item 13", verboseText: "Overall flight director authority and emergency evacuation decisions for the space station are held by mission Commander Zhang." },
      { id: 14, label: "Intel Item 14", verboseText: "The multi-layer thermal insulation blanket wrapped around the micro-meteorite deflection shield has a radiant gleaming silver finish." },
      { id: 15, label: "Intel Item 15", verboseText: "If solar flare radiation exceeds safety thresholds or a hull decompression occurs, the station computer will sound Distress-88." },
    ],
  },

  // 5. SACHIN CHOPRA (23/IT/143) - Neo-Tokyo Cyberpunk Syndicate
  {
    rollNumber: "23/IT/143",
    normalizedRoll: "23IT143",
    themeTitle: "Neo-Tokyo Cyber-Syndicate Intercept Log",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "High command confirmed that Field Operative unit 9 has officially been designated under the covert tactical callsign Cipher-9 for all dispatches." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to unforeseen diplomatic escalations along the Spree river, the primary rendezvous safehouse has been relocated strictly to central Berlin." },
      { id: 3, label: "Intel Item 3", verboseText: "Surveillance logs indicate the covert courier asset exchange will take place precisely at 03:15 AM before the morning street cleaning shift." },
      { id: 4, label: "Intel Item 4", verboseText: "Specialized containment equipment and high-yield thermal shields have been transferred to secure storage hangar Block-7 near the rail terminal." },
      { id: 5, label: "Intel Item 5", verboseText: "The electronic keypad authentication code for accessing the subterranean deep vault was reset by central security to numerical passkey 8492." },
      { id: 6, label: "Intel Item 6", verboseText: "The classified neural biotechnology research dossier was authored under strict secrecy by chief research scientist Dr. Vance." },
      { id: 7, label: "Intel Item 7", verboseText: "Emergency tactical communications between reconnaissance units in the sector must exclusively broadcast on encrypted radio frequency Ch-14." },
      { id: 8, label: "Intel Item 8", verboseText: "The primary transport convoy carrying backup industrial battery banks was dispatched via heavy armored freight locomotive Train-4B." },
      { id: 9, label: "Intel Item 9", verboseText: "To identify friendly liaisons on the crowded subway terminal platform, undercover operatives are strictly instructed to wear a bright red scarf." },
      { id: 10, label: "Intel Item 10", verboseText: "The long-range satellite orbital sweep operation over the southern hemisphere has officially been designated under naval operational code name Blue Horizon." },
      { id: 11, label: "Intel Item 11", verboseText: "Perimeter telemetry confirmed that the secondary tactical relay node has been established inside the fortified boundary perimeter of Zone-D." },
      { id: 12, label: "Intel Item 12", verboseText: "The encrypted optical solid-state drive recovered from the subterranean server rack contained exactly 42 files detailing the biological archives." },
      { id: 13, label: "Intel Item 13", verboseText: "Tactical leadership and frontline operational authority for the high-risk extraction mission has been formally delegated to veteran squad commander Agent Cross." },
      { id: 14, label: "Intel Item 14", verboseText: "The synthesized catalytic mineral alloy specimen stored in the magnetic suspension chamber possesses an unmistakable lustrous matte gold surface finish." },
      { id: 15, label: "Intel Item 15", verboseText: "In the critical event of total perimeter compromise or imminent capture, all field agents are pre-authorized to broadcast emergency distress beacon SOS-99." },
    ],
  },

  // 6. SANSHUBH GUPTA (23/IT/149) - Alpine Steampunk Locomotive
  {
    rollNumber: "23/IT/149",
    normalizedRoll: "23IT149",
    themeTitle: "Trans-Siberian Armored Clockwork Express Log",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "Imperial railroad dispatch confirmed that the massive twin-boiler steam locomotive has received the official engine code Iron-Loco." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to heavy blizzard snowdrifts clogging the gorge, the primary water refilling depot was moved to Baikal Pass." },
      { id: 3, label: "Intel Item 3", verboseText: "The mechanical furnace stoking and high-pressure steam valve release will occur precisely at 04:50 AM before morning departure." },
      { id: 4, label: "Intel Item 4", verboseText: "Reserve coal wagons and reinforced snowplow cutting blades are secured directly behind the engine inside Tender-2." },
      { id: 5, label: "Intel Item 5", verboseText: "The heavy combination code locking the locomotive steam pressure governor valve was set by railroad safety to code 9123." },
      { id: 6, label: "Intel Item 6", verboseText: "The complex thermodynamic boiler design schematics were drafted and approved by imperial chief locomotive engineer Engineer Ivan." },
      { id: 7, label: "Intel Item 7", verboseText: "Telegraphic communication along the snowy track network must transmit along insulated telegraph cable line Wire-7." },
      { id: 8, label: "Intel Item 8", verboseText: "The heavy armored freight train carrying replacement steel rails was identified on track schedules as Engine Vostok." },
      { id: 9, label: "Intel Item 9", verboseText: "To signal clear tracks across frozen mountain bridges in low visibility, the locomotive smoke stack will emit a thick white plume." },
      { id: 10, label: "Intel Item 10", verboseText: "The emergency winter supply transportation across the Siberian mountain corridor has been codenamed Operation Blizzard." },
      { id: 11, label: "Intel Item 11", verboseText: "Switching station controllers confirmed that all express trains are cleared for non-stop transit along Track-M." },
      { id: 12, label: "Intel Item 12", verboseText: "The conductor's logbook recovered from the forward cab recorded exactly 16 records of coal tonnage consumption." },
      { id: 13, label: "Intel Item 13", verboseText: "Operational responsibility for train throttle control and winter bridge crossings rests with head train master Conductor Boris." },
      { id: 14, label: "Intel Item 14", verboseText: "The heavy cowcatcher plow mounted on the front chassis is forged from dense industrial dark tungsten alloy." },
      { id: 15, label: "Intel Item 15", verboseText: "In the event of track sabotage or avalanche derailment, the crew must trigger the locomotive steam acoustic alarm Siren-33." },
    ],
  },

  // 7. SUMAY MITTAL (23/IT/163) - Subterranean Crystal Mine
  {
    rollNumber: "23/IT/163",
    normalizedRoll: "23IT163",
    themeTitle: "Subterranean Geode Extraction Terminal Dispatch",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "Underground mining operations control confirmed that the automated heavy tunnel borer has been registered as Drill-Core-8." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to toxic subterranean gas seepage in upper tunnels, the emergency miner shelter was relocated deeper to Obsidian Cavern." },
      { id: 3, label: "Intel Item 3", verboseText: "The acoustic seismic blast to crack the raw crystal geode seam is scheduled to fire precisely at 10:30 PM shift end." },
      { id: 4, label: "Intel Item 4", verboseText: "Hydraulic rock support jacks and high-yield ventilation fans are stored in reinforced underground cavern Shaft-4." },
      { id: 5, label: "Intel Item 5", verboseText: "The electronic keypad passkey to open the explosive blasting cap locker was updated by mining safety to passcode 5581." },
      { id: 6, label: "Intel Item 6", verboseText: "The geological subterranean seismic stability analysis was verified and published by senior mining engineer Geologist Mira." },
      { id: 7, label: "Intel Item 7", verboseText: "Underground low-frequency radio comms between mining teams must tune strictly to leaky-feeder cable frequency Radio-19." },
      { id: 8, label: "Intel Item 8", verboseText: "The massive heavy-duty electric rail ore cart carrying harvested crystal boulders was cataloged as Hauler Colossus." },
      { id: 9, label: "Intel Item 9", verboseText: "To indicate safe walking paths through unmapped cave fissures, miners spray-paint marker arrows using an unmistakable green glow dye." },
      { id: 10, label: "Intel Item 10", verboseText: "The classified subterranean mineral extraction enterprise is officially designated across mining company dossiers as Project Bedrock." },
      { id: 11, label: "Intel Item 11", verboseText: "Ultrasonic sonar survey probes revealed that the densest vein of pure luminescent crystal ore is concentrated in Cavern-E." },
      { id: 12, label: "Intel Item 12", verboseText: "The electronic geological monitor mounted on the borehole wall archived exactly 24 seismic vibration event files." },
      { id: 13, label: "Intel Item 13", verboseText: "Overall site direction and underground safety evacuation protocols are commanded by veteran mining excavation supervisor Foreman Seth." },
      { id: 14, label: "Intel Item 14", verboseText: "The extraordinary high-grade geode specimen harvested from the lower trench displays jagged clusters of lustrous raw amethyst." },
      { id: 15, label: "Intel Item 15", verboseText: "In the event of a catastrophic tunnel collapse or water breach, miners are instructed to broadcast emergency alarm Evac-66." },
    ],
  },

  // 8. UTKARSH GUPTA (23/IT/167) - Amazon Rainforest Arachnid Recon
  {
    rollNumber: "23/IT/167",
    normalizedRoll: "23IT167",
    themeTitle: "Jungle Ruins Biomechanical Reconnaissance Feed",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "Field command confirmed that the eight-legged biomechanical reconnaissance drone has been assigned tactical unit ID Spider-Recon." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to heavy monsoonal flash flooding along the river basin, the forward scouting perimeter was moved to Canopy Ruins." },
      { id: 3, label: "Intel Item 3", verboseText: "Drone acoustic mapping of the ancient overgrown temple entrance is scheduled to commence at precisely 05:45 AM at first light." },
      { id: 4, label: "Intel Item 4", verboseText: "Spare carbon-fiber spider leg struts and optical camera sensors are cached inside weather-sealed container Outpost-6." },
      { id: 5, label: "Intel Item 5", verboseText: "The digital keypad PIN to unlock the drone recharge station nestled in the banyan tree was programmed as pin 2740." },
      { id: 6, label: "Intel Item 6", verboseText: "The botanical taxonomy study of rare rainforest fungal bioluminescence was cataloged by field researcher Ecologist Silva." },
      { id: 7, label: "Intel Item 7", verboseText: "High-frequency microwave telemetry transmissions through the dense jungle tree canopy must transmit across Channel-9." },
      { id: 8, label: "Intel Item 8", verboseText: "The rapid-response scout quadcopter providing aerial radio relay over the rainforest was registered as Drone Jaguar." },
      { id: 9, label: "Intel Item 9", verboseText: "To differentiate team survey stakes from background foliage in night vision, stakes are marked with a reflective emerald band." },
      { id: 10, label: "Intel Item 10", verboseText: "The autonomous jungle flora and ancient temple exploration operation has been formally titled Operation Canopy." },
      { id: 11, label: "Intel Item 11", verboseText: "Micro-drone radar scanning confirmed that the ancient subterranean temple burial vault is located inside Quadrant-J." },
      { id: 12, label: "Intel Item 12", verboseText: "The drone thermal sensor memory card retrieved from the field contained exactly 38 footage sequences of nocturnal wildlife." },
      { id: 13, label: "Intel Item 13", verboseText: "Field reconnaissance coordination and drone telemetry monitoring is directed by veteran rainforest guide Tracker Diego." },
      { id: 14, label: "Intel Item 14", verboseText: "The antique carved relic recovered from the stone altar features intricate weathered engravings cast in mossy bronze." },
      { id: 15, label: "Intel Item 15", verboseText: "Should the scouting drone encounter hostile poachers or catastrophic battery failure, it will fire its distress Flare-44." },
    ],
  },

  // 9. YASH KALRA (23/IT/178) - Sky-Island Arcane Citadel
  {
    rollNumber: "23/IT/178",
    normalizedRoll: "23IT178",
    themeTitle: "Floating Sky-Island Arcane Defense Chronicle",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "The Citadel high council confirmed that the levitating fortress island has officially been designated as Sky-Citadel in aerial charts." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to unpredictable arcane mana storms across the southern rift, the fleet mooring dock was moved to Cloud Reach." },
      { id: 3, label: "Intel Item 3", verboseText: "The ritual alignment of the central floating levitation crystal will occur precisely at 07:10 PM during sunset twilight." },
      { id: 4, label: "Intel Item 4", verboseText: "Ancient runic warding scrolls and gravity dampening catalysts are kept locked inside fortified observatory Tower-5." },
      { id: 5, label: "Intel Item 5", verboseText: "The mystical door seal guarding the floating castle arcane library can only be opened with the numeric passkey rune 8301." },
      { id: 6, label: "Intel Item 6", verboseText: "The scholarly treatise on anti-gravity crystal dynamics and atmospheric levitation was inscribed by Archmage Theron." },
      { id: 7, label: "Intel Item 7", verboseText: "Telepathic long-range communications between aerial island watchtowers must tune to the psychic frequency Telepath-11." },
      { id: 8, label: "Intel Item 8", verboseText: "The swift wooden celestial skiff carrying the council ambassadors through the clouds was identified as Skiff Falcon." },
      { id: 9, label: "Intel Item 9", verboseText: "To identify royal messenger skiffs approaching through the cloud veil, vessels fly a fluttering azure ribbon from the mast." },
      { id: 10, label: "Intel Item 10", verboseText: "The emergency magical defense mobilization to shield the floating island against storm winds is recorded as Ritual Aether." },
      { id: 11, label: "Intel Item 11", verboseText: "Arcane surveyors confirmed that the most stable magical gravity resonance field is anchored within the perimeter of Bastion-X." },
      { id: 12, label: "Intel Item 12", verboseText: "The enchanted chest discovered inside the castle vault contained exactly 21 scrolls detailing ancient levitation runes." },
      { id: 13, label: "Intel Item 13", verboseText: "Defense of the upper sky docks and commanding the aerial skiff guard has been assigned to veteran fortress commander Guardian Cormac." },
      { id: 14, label: "Intel Item 14", verboseText: "The ceremonial council talisman resting upon the throne cushion is forged with pure platinum and set with a glowing gilded sapphire." },
      { id: 15, label: "Intel Item 15", verboseText: "In the dire event of an arcane crystal failure causing island altitude drop, the high council will sound the magical alarm Ward-90." },
    ],
  },

  // 10. YATHARTH SACHDEVA (23/IT/180) - Antarctic Sub-Ice Paleoclimate Lab
  {
    rollNumber: "23/IT/180",
    normalizedRoll: "23IT180",
    themeTitle: "Antarctic Ice-Core Drilling Telemetry Record",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "Polar mission control confirmed that the deep ice-sheet thermal core drilling rig has been assigned project code Glacier-Core." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to violent 100-knot winds blowing over the polar ice shelf, the emergency snowcat shelter was shifted to Vostok Trench." },
      { id: 3, label: "Intel Item 3", verboseText: "The hydraulic core barrel extraction of two-million-year-old ice will take place precisely at 02:25 AM during low wind." },
      { id: 4, label: "Intel Item 4", verboseText: "High-torque thermal drill bits and cryogenic sample preservation cylinders are stored securely in insulated pod Shelter-8." },
      { id: 5, label: "Intel Item 5", verboseText: "The digital keypad security access code for the sub-zero ice archive freezer was updated by station security to key 1492." },
      { id: 6, label: "Intel Item 6", verboseText: "The definitive climatological study on prehistoric atmosphere composition was authored by senior researcher Glaciologist Nansen." },
      { id: 7, label: "Intel Item 7", verboseText: "Emergency ultra-high frequency radio contact with coastal icebreaker supply ships must transmit across channel UHF-27." },
      { id: 8, label: "Intel Item 8", verboseText: "The heavy tracked snowcat vehicle dispatched to ferry researchers across the glacier was logged as Snowcat Blizzard." },
      { id: 9, label: "Intel Item 9", verboseText: "To prevent whiteout disorientation during blizzard conditions, all researchers must wear a high-visibility orange parka." },
      { id: 10, label: "Intel Item 10", verboseText: "The international scientific expedition to drill through the polar ice cap is registered in science annals as Expedition Polaris." },
      { id: 11, label: "Intel Item 11", verboseText: "Ice-penetrating radar confirmed that the thickest and most pristine undisturbed ancient ice strata lies beneath Sector-S." },
      { id: 12, label: "Intel Item 12", verboseText: "The sealed cryogenic cooler box delivered to the laboratory contained exactly 47 samples of prehistoric atmospheric gas." },
      { id: 13, label: "Intel Item 13", verboseText: "Overall polar station leadership and survival emergency protocols are directed by veteran Arctic researcher Dr. Larsen." },
      { id: 14, label: "Intel Item 14", verboseText: "The extreme-depth core specimen extracted from three kilometers down features ancient ice with a shimmering frosted cobalt hue." },
      { id: 15, label: "Intel Item 15", verboseText: "In the event of total generator heating failure or whiteout isolation, the station radio must broadcast distress code SOS-11." },
    ],
  },

  // 11. VANSH (23/IT/206) - Kyoto Cybernetic Defense
  {
    rollNumber: "23/IT/206",
    normalizedRoll: "23IT206",
    themeTitle: "Kyoto Cyber-Ronin Perimeter Defense Dispatch",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "Tactical defense network headquarters confirmed that the armored cyborg combat frame has received the unit callsign Ronin-Mech." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to rogue android sightings near the water viaduct, the forward perimeter checkpoint was moved to Pagoda Bridge." },
      { id: 3, label: "Intel Item 3", verboseText: "The synchronized high-frequency plasma katana activation and sword calibration begins at precisely 11:15 PM under the moon." },
      { id: 4, label: "Intel Item 4", verboseText: "Spare titanium armor plates and replacement servo motors are kept inside the fortified combat armory Dojo-3." },
      { id: 5, label: "Intel Item 5", verboseText: "The electronic keypad code for releasing the heavy steel armor vault bulkhead was configured as cipher 7734." },
      { id: 6, label: "Intel Item 6", verboseText: "The martial swordplay combat algorithms and neural response programming were designed by master cyberneticist Sensei Kenji." },
      { id: 7, label: "Intel Item 7", verboseText: "Encrypted squad communications between rooftop patrol droids must transmit exclusively across narrow radio frequency Freq-40." },
      { id: 8, label: "Intel Item 8", verboseText: "The tactical rapid-deployment transport vehicle carrying ammunition was logged on street surveillance as Hover-Shuttle." },
      { id: 9, label: "Intel Item 9", verboseText: "To distinguish friendly cyborg guards during midnight street skirmishes, sentries are identified by a black sash tied around the chest." },
      { id: 10, label: "Intel Item 10", verboseText: "The citywide automated martial defense mobilization has been logged in imperial defense records as Protocol Shogunate." },
      { id: 11, label: "Intel Item 11", verboseText: "Infrared heat perimeter sensors confirmed that the rogue infiltrator androids are attempting to breach Gate-H." },
      { id: 12, label: "Intel Item 12", verboseText: "The encrypted military data stick recovered from the enemy scout held exactly 29 blueprints of city defense power grids." },
      { id: 13, label: "Intel Item 13", verboseText: "Command over frontline bridge security and duel engagement authorization has been placed with senior combat operative Samurai Ren." },
      { id: 14, label: "Intel Item 14", verboseText: "The ceremonial battle kabuto helmet worn by the frontline commander is decorated with high-gloss polished crimson lacquer." },
      { id: 15, label: "Intel Item 15", verboseText: "Should the inner defensive wall be breached by rogue units, field commanders are ordered to sound the citywide beacon Alarm-01." },
    ],
  },

  // 12. ARYAN GOEL (23/IT/209) - Volcanic Magma Power Refinery
  {
    rollNumber: "23/IT/209",
    normalizedRoll: "23IT209",
    themeTitle: "Planetary Magma Extraction Plant Telemetry",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "Geothermal planetary plant control confirmed that the primary liquid magma extraction siphon has been registered as Magma-Tap." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to sudden lava overflows near the lower cooling ponds, the central monitoring outpost was relocated to Caldera Rim." },
      { id: 3, label: "Intel Item 3", verboseText: "The high-pressure geothermal steam pressure release cycle is automated to vent precisely at 09:40 AM every solar cycle." },
      { id: 4, label: "Intel Item 4", verboseText: "Heavy ceramic heat shields and replacement tungsten cooling coils are stored in industrial bulkhead bunker Refinery-7." },
      { id: 5, label: "Intel Item 5", verboseText: "The emergency valve release keypad combination controlling cooling water pumps has been set by plant safety to code 6652." },
      { id: 6, label: "Intel Item 6", verboseText: "The thermodynamic calculation charts for magma energy conversion were authored by chief energy scientist Metallurgist Vulcan." },
      { id: 7, label: "Intel Item 7", verboseText: "Voice communications across the superheated caldera floor must exclusively utilize high-gain radio line Pipe-13." },
      { id: 8, label: "Intel Item 8", verboseText: "The heavy heat-resistant crawler vehicle carrying molten mineral ingots was registered in plant logs as Transporter Magma." },
      { id: 9, label: "Intel Item 9", verboseText: "To identify authorized technicians working near open lava vents, workers must wear a fireproof charred scarf around their helmets." },
      { id: 10, label: "Intel Item 10", verboseText: "The maximum-output geothermal power generation operation is recorded across industrial manuals as Project Inferno." },
      { id: 11, label: "Intel Item 11", verboseText: "Plant pressure gauges confirmed that the highest thermal energy output is currently flowing through extraction intake Valve-V." },
      { id: 12, label: "Intel Item 12", verboseText: "The control room master telemetry console recorded and verified exactly 35 gauges showing normal subterranean pressure." },
      { id: 13, label: "Intel Item 13", verboseText: "On-site safety shutdown authority and lava flow diversion operations are governed by senior hazardous materials officer Inspector Kahn." },
      { id: 14, label: "Intel Item 14", verboseText: "The volcanic rock samples extracted from the magma lake edge possess an unmistakable polished surface of scorched obsidian." },
      { id: 15, label: "Intel Item 15", verboseText: "In the event of an imminent volcanic eruption or steam explosion, plant operators must trigger emergency evacuation siren Purge-99." },
    ],
  },

  // 13. ANSH KOTNALA (23/ME/53) - Dieselpunk Lunar Base Launch Complex
  {
    rollNumber: "23/ME/53",
    normalizedRoll: "23ME53",
    themeTitle: "1950s Lunar Base Rocket Gantry Launch Log",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "Lunar colony command confirmed that the heavy riveted steel gantry launch tower has received the flight code Lunar-Gantry." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to meteorite dust showers on the northern plains, the lunar surface rover expedition route was routed via Tranquility Crater." },
      { id: 3, label: "Intel Item 3", verboseText: "Liquid oxygen propellant fueling and rocket engine igniter checks are scheduled to conclude at precisely 04:05 PM lunar standard time." },
      { id: 4, label: "Intel Item 4", verboseText: "Spare vacuum tube electronics and analog computing units are secured in pressurized lunar habitat Hangar-1." },
      { id: 5, label: "Intel Item 5", verboseText: "The mechanical rotary combination code for the airlock hatch leading to the rocket gantry was set to passcode 3820." },
      { id: 6, label: "Intel Item 6", verboseText: "The trajectory calculations for trans-Earth injection were calculated and verified by senior rocket flight master Director Aldrin." },
      { id: 7, label: "Intel Item 7", verboseText: "Ground-to-space analog communications between the moonbase and the rocket cockpit must tune to VHF frequency VHF-08." },
      { id: 8, label: "Intel Item 8", verboseText: "The balloon-tired lunar surface transport truck transporting astronaut flight crew was designated as Rover Apollo." },
      { id: 9, label: "Intel Item 9", verboseText: "Astronaut flight suits designed for lunar EVA are distinguished by a retro-reflective silver patch sewn onto the left chest." },
      { id: 10, label: "Intel Item 10", verboseText: "The historical 1950s lunar mining and rocket launch program is officially titled across state documents as Mission Selenology." },
      { id: 11, label: "Intel Item 11", verboseText: "Seismic monitors on the lunar surface confirmed that the subterranean launch silo blast trench is cut into Trench-L." },
      { id: 12, label: "Intel Item 12", verboseText: "The punch-card flight computer located inside the rocket cabin processed and stored exactly 14 transcripts of telemetry data." },
      { id: 13, label: "Intel Item 13", verboseText: "Chief commander of the lunar rocket launch and spacecraft commander duties are assigned to veteran test pilot Astronaut Gordon." },
      { id: 14, label: "Intel Item 14", verboseText: "The rocket aerodynamic skin plating is constructed from heavy sheets of hand-riveted brushed steel." },
      { id: 15, label: "Intel Item 15", verboseText: "In the event of an engine abort or launchpad fire, the gantry crew will sound emergency lunar distress siren Mayday-22." },
    ],
  },

  // 14. VANSH SACHDEVA (23/ME/281) - Skyscraper Rooftop Eco-Settlement
  {
    rollNumber: "23/ME/281",
    normalizedRoll: "23ME281",
    themeTitle: "Overgrown Metropolis Rooftop Colony Journal",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "Rooftop community council confirmed that the salvaged skyscraper garden settlement has been named Eden-High." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to overgrown jungle ivy blocking the lower stairwells, the primary rainwater harvesting barrels were shifted to Metro Summit." },
      { id: 3, label: "Intel Item 3", verboseText: "The daily solar battery charge inspection and community garden watering starts at precisely 12:50 PM as the sun crests." },
      { id: 4, label: "Intel Item 4", verboseText: "Salvaged automobile windshields and steel reinforcement bars for the greenhouse are cached in storage room Greenhouse-2." },
      { id: 5, label: "Intel Item 5", verboseText: "The heavy padlocked iron gate securing the community rooftop pantry can be unlocked with the numerical combination lock 8014." },
      { id: 6, label: "Intel Item 6", verboseText: "The botanical survival handbook detailing medicinal herbs growing on high rooftops was compiled by community leader Herbalist Maya." },
      { id: 7, label: "Intel Item 7", verboseText: "Citizen band walkie-talkie communication between neighboring skyscraper settlements transmits on frequency CB-15." },
      { id: 8, label: "Intel Item 8", verboseText: "The makeshift bicycle-powered cargo winch hoisting supplies from street level was cataloged as Pulley-Crane." },
      { id: 9, label: "Intel Item 9", verboseText: "To identify scavengers returning from the ruined streets below, scouts display a distinctive blue denim patch on their jackets." },
      { id: 10, label: "Intel Item 10", verboseText: "The mutual-aid rooftop survival and agricultural pact is recorded across survivor groups under the banner Community Solaris." },
      { id: 11, label: "Intel Item 11", verboseText: "Wind energy surveys confirmed that the highest steady gusts for the tin-blade wind turbines blow across Parapet-W." },
      { id: 12, label: "Intel Item 12", verboseText: "The survivor weather station logbook kept beside the water barrel recorded exactly 26 journals of rainfall data." },
      { id: 13, label: "Intel Item 13", verboseText: "Perimeter defense and lookout watch duty across the skyscraper parapets is supervised by veteran scavenger Scavenger Jonas." },
      { id: 14, label: "Intel Item 14", verboseText: "The blades of the homemade rooftop wind turbine were crafted out of salvaged sheets of weathered rusted tin." },
      { id: 15, label: "Intel Item 15", verboseText: "In the event of an structural collapse or violent storm, the rooftop colony will ignite emergency rooftop signal Beacon-40." },
    ],
  },

  // 15. KARTAVYA RUSTAGI (23/SE/85) - Cryogenic Quantum Computation Chamber
  {
    rollNumber: "23/SE/85",
    normalizedRoll: "23SE85",
    themeTitle: "Deep-Space Quantum Dilution Computer Terminal",
    facts: [
      { id: 1, label: "Intel Item 1", verboseText: "Central deep-space laboratory operations confirmed that the main dilution refrigerator computing core has received the code Quantum-Core." },
      { id: 2, label: "Intel Item 2", verboseText: "Due to cosmic ray bursts detected in the forward sensor array, the primary quantum optical observation post was shifted to Nebula Cluster." },
      { id: 3, label: "Intel Item 3", verboseText: "The sub-kelvin laser cooling cycle to drop qubits to fifteen millikelvin begins precisely at 03:30 AM station time." },
      { id: 4, label: "Intel Item 4", verboseText: "High-purity liquid helium vacuum flasks and superconducting coaxial cables are stored inside pressurized laboratory Bay-7." },
      { id: 5, label: "Intel Item 5", verboseText: "The digital cryptographic key to override the magnetic isolation chamber door lock was programmed as key 9901." },
      { id: 6, label: "Intel Item 6", verboseText: "The groundbreaking theorem on topological quantum error correction was proven and published by lead scientist Physicist Heisenberg." },
      { id: 7, label: "Intel Item 7", verboseText: "Direct qubit state telemetry transmissions with the quantum entanglement bridge must transmit on Microwave-12." },
      { id: 8, label: "Intel Item 8", verboseText: "The automated deep-space drone probe inspecting external quantum antenna arrays was logged as Probe Voyager." },
      { id: 9, label: "Intel Item 9", verboseText: "To identify critical high-voltage superconducting power conduits in the dark chamber, cables are jacketed with a violet cable wrap." },
      { id: 10, label: "Intel Item 10", verboseText: "The classified quantum supremacy computation initiative has been officially registered under codename Protocol Entanglement." },
      { id: 11, label: "Intel Item 11", verboseText: "Telemetry monitors confirmed that the lowest thermal decoherence and purest quantum state exist within Manifold-Q." },
      { id: 12, label: "Intel Item 12", verboseText: "The quantum register diagnostic readout terminal stored and validated exactly 64 states of superposition data." },
      { id: 13, label: "Intel Item 13", verboseText: "Operational control of the dilution chandelier and quantum qubit initialization is commanded by chief technician Operator Dirac." },
      { id: 14, label: "Intel Item 14", verboseText: "The high-conductivity tiered plates of the quantum dilution chandelier are electroplated with lustrous palladium gold." },
      { id: 15, label: "Intel Item 15", verboseText: "If the cryogenic refrigeration system loses vacuum pressure or suffers a thermal quench, the computer will trigger Reboot-88." },
    ],
  },
];

export const DEFAULT_LSTM_DATASET: StudentLstmDataset = ROSTER_LSTM_DATASETS[4]; // Default to Cyberpunk dataset

export function getStudentLstmDataset(rollNumber: string): StudentLstmDataset {
  if (!rollNumber) return DEFAULT_LSTM_DATASET;
  const clean = rollNumber.replace(/[\/\-\s]/g, "").toUpperCase();
  const found = ROSTER_LSTM_DATASETS.find(
    (d) => d.normalizedRoll === clean || d.rollNumber.toUpperCase() === rollNumber.trim().toUpperCase()
  );
  return found || {
    ...DEFAULT_LSTM_DATASET,
    rollNumber,
  };
}

// Retain legacy export for backward compatibility
export const VERBOSE_STORY_FACTS = DEFAULT_LSTM_DATASET.facts;
export const TARGET_FACTS = DEFAULT_LSTM_DATASET.facts.map((f) => ({
  id: f.id,
  fact: f.label,
}));
