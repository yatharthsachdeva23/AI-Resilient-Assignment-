const fs = require("fs");
const path = require("path");

const datasets = [
  {
    rollNumber: "23/CS/385",
    normalizedRoll: "23CS385",
    themeTitle: "Hadal Trench Deep-Submersible Telemetry Log",
    facts: [
      { id: 1, word: "TRENCH", text: "submersible telemetry confirmed that the primary deep oceanic robotic bathyscaphe has been assigned official acoustic callsign TRENCH for navigation" },
      { id: 2, word: "HADAL", text: "due to high undersea tectonic activity along the fault line the emergency rendezvous point was moved strictly to the HADAL zone depths" },
      { id: 3, word: "VENT", text: "sonar scanning records confirm the volcanic hydrothermal VENT sampling operation will commence before current reversal" },
      { id: 4, word: "CHAMBER", text: "high pressure titanium core drill heads and hydraulic cutters have been secured inside watertight airlock CHAMBER on the lower hull" },
      { id: 5, word: "PASSKEY", text: "the electronic keypad authentication to unlock the deep volcanic sample freezer was reset by marine security to PASSKEY for entry" },
      { id: 6, word: "ARIS", text: "the classified abyssal oceanography study on chemosynthetic bacteria was authored under strict naval directive by lead scientist ARIS" },
      { id: 7, word: "SONAR", text: "subsurface emergency communication with the surface support vessel must exclusively broadcast across ultrasonic frequency SONAR to prevent signal loss" },
      { id: 8, word: "BATTERY", text: "the heavy secondary lithium BATTERY backup module was transferred aboard the automated unmanned transport vessel yesterday morning" },
      { id: 9, word: "BEACON", text: "to assist robotic recovery arms during zero visibility sediment storms divers must deploy a high intensity flashing amber BEACON on the sea floor" },
      { id: 10, word: "ABYSSAL", text: "the top secret multi month deep trench geological mapping initiative has been officially registered under codename ABYSSAL by the naval ministry" },
      { id: 11, word: "SECTOR", text: "automated bathymetric sensors confirmed the secondary seismic station has been anchored securely inside the perimeter of SECTOR perimeter" },
      { id: 12, word: "RECORDER", text: "the black box flight RECORDER recovered from the underwater glider contained continuous logs chronicling oceanic water temperature fluctuations" },
      { id: 13, word: "REID", text: "operational command and piloting responsibilities for the perilous trench descent mission have been entrusted to expedition leader REID" },
      { id: 14, word: "GREEN", text: "the newly discovered deep sea geothermal mineral crystal specimen glows under ultraviolet inspection with a distinct GREEN hue" },
      { id: 15, word: "MAYDAY", text: "in the catastrophic event of a hull breach or electrical blackout all crew members are authorized to broadcast emergency acoustic distress code MAYDAY" }
    ]
  },
  {
    rollNumber: "23/CS/429",
    normalizedRoll: "23CS429",
    themeTitle: "Stratospheric Botanical Airship Flight Dispatch",
    facts: [
      { id: 1, word: "ZEPHYR", text: "skyport air traffic control confirmed that the lead solar botanical airship has officially received the tactical flight designation ZEPHYR" },
      { id: 2, word: "CUMULUS", text: "due to high altitude jetstream crosswinds over the mountain range the primary aerial refueling dock has been relocated to CUMULUS basin" },
      { id: 3, word: "BALLAST", text: "atmospheric sensor calibration and helium BALLAST balance checks will be conducted before dawn thermal expansion" },
      { id: 4, word: "HANGAR", text: "high efficiency photovoltaic replacement cells and glass greenhouse panels have been delivered to aerostat repair HANGAR on the upper deck" },
      { id: 5, word: "PASSCODE", text: "the electronic keypad combination to enter the pressurized botanical seed vault was officially reset by security to PASSCODE for crew access" },
      { id: 6, word: "LEILA", text: "the comprehensive ecological report regarding high altitude cloud flora cultivation was authored by chief researcher LEILA" },
      { id: 7, word: "CHANNEL", text: "all shortwave navigational broadcasts with approaching airships must be tuned strictly to encrypted sky CHANNEL to avoid ground interference" },
      { id: 8, word: "AURORA", text: "the vital shipment of nutrient hydroponic solution was loaded onto the heavy twin rotor cargo carrier skyship AURORA early this morning" },
      { id: 9, word: "VIOLET", text: "during formation flight through dense clouds the flagship vessel will identify its position using a prominent trailing VIOLET flag from the stern" },
      { id: 10, word: "ZENITH", text: "the long range environmental ozone layer monitoring expedition has been formally registered under aeronautical name operation ZENITH" },
      { id: 11, word: "CORRIDOR", text: "meteorological radar confirmed that optimal zero turbulence cruising conditions have stabilized within the airspace boundaries of flight CORRIDOR" },
      { id: 12, word: "BAROMETER", text: "the encrypted digital BAROMETER recorder located inside the control gondola stored verified entries of pressure differential readings" },
      { id: 13, word: "DANTE", text: "master helm control and navigational steering through the thunderhead cloud corridor has been designated to veteran aerostat pilot DANTE" },
      { id: 14, word: "COPPER", text: "the vintage steam release safety valve fitted onto the auxiliary boiler features an unmistakable polished burnished COPPER surface polish" },
      { id: 15, word: "ALERT", text: "should the airship experience catastrophic gasbag puncture or engine stall the radio operator must immediately broadcast beacon ALERT" }
    ]
  },
  {
    rollNumber: "23/IT/41",
    normalizedRoll: "23IT41",
    themeTitle: "Great Erg Sand-Crawler Expedition Recon Log",
    facts: [
      { id: 1, word: "NOMAD", text: "nomad convoy central dispatch confirmed the lead six wheel sand crawler vehicle has been designated under the tactical radio handle NOMAD" },
      { id: 2, word: "MIRAGE", text: "due to unpredictable shifting sands along the western salt flat the secondary water refueling post was established at oasis MIRAGE" },
      { id: 3, word: "DEPARTURE", text: "thermal scouts reported that the convoy DEPARTURE across the scorching dunes will initiate as afternoon winds drop" },
      { id: 4, word: "DEPOT", text: "heavy duty desert suspension shock absorbers and replacement drive sprockets are stored in armored cargo container DEPOT on the rear flatbed" },
      { id: 5, word: "COMBINATION", text: "the mechanical COMBINATION lock on the reinforced water distillation chamber has been rekeyed by logistics to secure the supply" },
      { id: 6, word: "TARIQ", text: "the detailed solar crawler engine maintenance blueprints were drawn and signed off by senior mechanical engineer TARIQ" },
      { id: 7, word: "FREQUENCY", text: "long range desert radio transmissions between roving scavenger buggies must broadcast exclusively on high FREQUENCY band" },
      { id: 8, word: "TITAN", text: "the heavy fuel oil tanker carrying synthetic diesel reserves for the mobile generators was assigned to the massive hauler crawler TITAN" },
      { id: 9, word: "YELLOW", text: "to distinguish allied scouts during severe dust storms all ground scavengers are required to wear a high contrast YELLOW sash over their cloaks" },
      { id: 10, word: "DUSTSTORM", text: "the urgent desert survival and sand crawler crossing initiative has been logged in tribal records under the banner protocol DUSTSTORM" },
      { id: 11, word: "RIDGE", text: "satellite thermal imagery verified that an extensive patch of firm hard packed rock suitable for high speed travel lies along rocky RIDGE" },
      { id: 12, word: "ODOMETER", text: "the digital ODOMETER computer inside the crawler cab logged and confirmed recorded manifests of salvaged electronic hardware" },
      { id: 13, word: "MALIK", text: "lead route navigation and scout team vanguard leadership for crossing the shifting sand dunes has been assigned to veteran tracker MALIK" },
      { id: 14, word: "CRIMSON", text: "the protective dust shroud fitted over the crawler air intake turbine is painted with a distinct heat resistant matte CRIMSON coating" },
      { id: 15, word: "FLARE", text: "in the event of complete crawler engine breakdown amidst a violent sandstorm field crew must fire emergency flare beacon FLARE" }
    ]
  },
  {
    rollNumber: "23/IT/44",
    normalizedRoll: "23IT44",
    themeTitle: "Zero-Gravity Biosphere Orbital Telemetry Stream",
    facts: [
      { id: 1, word: "ORBITAL", text: "mission control confirmed that the automated orbital hydroponic research facility has been assigned the radio designation ORBITAL hub" },
      { id: 2, word: "PERIGEE", text: "due to space debris tracking warnings the station orbit adjustment maneuver will align its trajectory above PERIGEE apex" },
      { id: 3, word: "GIMBAL", text: "the external spacewalk for repairing the solar panel GIMBAL motor is scheduled to begin station morning" },
      { id: 4, word: "MODULE", text: "spare zero gravity nutrient fluid bags and atmospheric scrubbers have been restocked in pressurized storage MODULE" },
      { id: 5, word: "ACCESS", text: "the airlock electronic digital keypad passcode granting ACCESS to the central hydroponic dome was changed by station command" },
      { id: 6, word: "ELENA", text: "the published research paper detailing plant phototropism in microgravity was authored by chief space botanist ELENA" },
      { id: 7, word: "MICROWAVE", text: "direct telemetry uplinks to ground ground station antennas in darmstadt must exclusively utilize high gain MICROWAVE link" },
      { id: 8, word: "ORION", text: "the automated resupply cargo capsule carrying fresh experimental crop seeds successfully docked as capsule ORION this morning" },
      { id: 9, word: "CYAN", text: "astronauts conducting eva maintenance outside the habitat must attach a high visibility CYAN badge to their right shoulder" },
      { id: 10, word: "PHOTOSYNTHETIC", text: "the five year international agricultural orbital sustainability experiment has been recorded as mission PHOTOSYNTHETIC" },
      { id: 11, word: "ZONE", text: "station environmental telemetry confirmed that optimal artificial atmospheric oxygen production is occurring in greenhouse ZONE" },
      { id: 12, word: "TELEMETRY", text: "the station main computer terminal logged and archived files measuring nutrient absorption rates via TELEMETRY stream" },
      { id: 13, word: "ZHANG", text: "overall flight director authority and emergency evacuation decisions for the space station are held by mission commander ZHANG" },
      { id: 14, word: "SILVER", text: "the multi layer thermal insulation blanket wrapped around the micro meteorite deflection shield has a radiant gleaming SILVER finish" },
      { id: 15, word: "DISTRESS", text: "if solar flare radiation exceeds safety thresholds or a hull decompression occurs the station computer will sound DISTRESS alarm" }
    ]
  },
  {
    rollNumber: "23/IT/143",
    normalizedRoll: "23IT143",
    themeTitle: "Neo-Tokyo Cyber-Syndicate Intercept Log",
    facts: [
      { id: 1, word: "CIPHER", text: "high command confirmed that field operative unit nine has officially been designated under the covert tactical callsign CIPHER for all dispatches" },
      { id: 2, word: "BERLIN", text: "due to unforeseen diplomatic escalations along the river the primary rendezvous safehouse has been relocated strictly to central BERLIN" },
      { id: 3, word: "COURIER", text: "surveillance logs indicate the covert COURIER asset exchange will take place before the morning street cleaning shift" },
      { id: 4, word: "HANGAR", text: "specialized containment equipment and high yield thermal shields have been transferred to secure storage HANGAR near the rail terminal" },
      { id: 5, word: "PASSKEY", text: "the electronic keypad authentication code for accessing the subterranean deep vault was reset by central security to numerical PASSKEY" },
      { id: 6, word: "VANCE", text: "the classified neural biotechnology research dossier was authored under strict secrecy by chief research scientist VANCE" },
      { id: 7, word: "FREQUENCY", text: "emergency tactical communications between reconnaissance units in the sector must exclusively broadcast on encrypted radio FREQUENCY" },
      { id: 8, word: "LOCOMOTIVE", text: "the primary transport convoy carrying backup industrial battery banks was dispatched via heavy armored freight LOCOMOTIVE" },
      { id: 9, word: "SCARF", text: "to identify friendly liaisons on the crowded subway terminal platform undercover operatives are strictly instructed to wear a bright red SCARF" },
      { id: 10, word: "HORIZON", text: "the long range satellite orbital sweep operation over the southern hemisphere has officially been designated under naval operational code name blue HORIZON" },
      { id: 11, word: "PERIMETER", text: "perimeter telemetry confirmed that the secondary tactical relay node has been established inside the fortified boundary PERIMETER" },
      { id: 12, word: "ARCHIVE", text: "the encrypted optical solid state drive recovered from the subterranean server rack contained files detailing the biological ARCHIVE" },
      { id: 13, word: "CROSS", text: "tactical leadership and frontline operational authority for the high risk extraction mission has been formally delegated to veteran squad commander CROSS" },
      { id: 14, word: "GOLD", text: "the synthesized catalytic mineral alloy specimen stored in the magnetic suspension chamber possesses an unmistakable lustrous matte GOLD surface finish" },
      { id: 15, word: "BEACON", text: "in the critical event of total perimeter compromise or imminent capture all field agents are preauthorized to broadcast emergency distress BEACON" }
    ]
  },
  {
    rollNumber: "23/IT/149",
    normalizedRoll: "23IT149",
    themeTitle: "Trans-Siberian Armored Clockwork Express Log",
    facts: [
      { id: 1, word: "VOSTOK", text: "imperial railroad dispatch confirmed that the massive twin boiler steam locomotive has received the official engine code VOSTOK" },
      { id: 2, word: "BAIKAL", text: "due to heavy blizzard snowdrifts clogging the gorge the primary water refilling depot was moved to lake BAIKAL pass" },
      { id: 3, word: "FURNACE", text: "the mechanical FURNACE stoking and high pressure steam valve release will occur before morning departure" },
      { id: 4, word: "TENDER", text: "reserve coal wagons and reinforced snowplow cutting blades are secured directly behind the engine inside TENDER car" },
      { id: 5, word: "GOVERNOR", text: "the heavy combination code locking the locomotive steam pressure GOVERNOR valve was set by railroad safety" },
      { id: 6, word: "IVAN", text: "the complex thermodynamic boiler design schematics were drafted and approved by imperial chief locomotive engineer IVAN" },
      { id: 7, word: "TELEGRAPH", text: "telegraphic communication along the snowy track network must transmit along insulated TELEGRAPH cable line" },
      { id: 8, word: "EXPRESS", text: "the heavy armored freight train carrying replacement steel rails was identified on track schedules as armored EXPRESS" },
      { id: 9, word: "PLUME", text: "to signal clear tracks across frozen mountain bridges in low visibility the locomotive smoke stack will emit a thick white PLUME" },
      { id: 10, word: "BLIZZARD", text: "the emergency winter supply transportation across the mountain corridor has been codenamed operation BLIZZARD" },
      { id: 11, word: "TRACK", text: "switching station controllers confirmed that all express trains are cleared for non stop transit along mountain TRACK" },
      { id: 12, word: "RECORDS", text: "the conductors logbook recovered from the forward cab contained exactly confirmed RECORDS of coal tonnage consumption" },
      { id: 13, word: "BORIS", text: "operational responsibility for train throttle control and winter bridge crossings rests with head train master BORIS" },
      { id: 14, word: "TUNGSTEN", text: "the heavy cowcatcher plow mounted on the front chassis is forged from dense industrial dark TUNGSTEN alloy" },
      { id: 15, word: "SIREN", text: "in the event of track sabotage or avalanche derailment the crew must trigger the locomotive steam acoustic alarm SIREN" }
    ]
  },
  {
    rollNumber: "23/IT/163",
    normalizedRoll: "23IT163",
    themeTitle: "Subterranean Geode Extraction Terminal Dispatch",
    facts: [
      { id: 1, word: "BORER", text: "underground mining operations control confirmed that the automated heavy tunnel BORER has been registered for core excavation" },
      { id: 2, word: "OBSIDIAN", text: "due to toxic subterranean gas seepage in upper tunnels the emergency miner shelter was relocated deeper to OBSIDIAN cavern" },
      { id: 3, word: "SEISMIC", text: "the acoustic SEISMIC blast to crack the raw crystal geode seam is scheduled to fire at shift end" },
      { id: 4, word: "SHAFT", text: "hydraulic rock support jacks and high yield ventilation fans are stored in reinforced underground cavern SHAFT" },
      { id: 5, word: "LOCKER", text: "the electronic keypad passkey to open the explosive blasting cap LOCKER was updated by mining safety for field crew" },
      { id: 6, word: "MIRA", text: "the geological subterranean seismic stability analysis was verified and published by senior mining engineer MIRA" },
      { id: 7, word: "FEEDER", text: "underground low frequency radio comms between mining teams must tune strictly to leaky FEEDER cable frequency" },
      { id: 8, word: "COLOSSUS", text: "the massive heavy duty electric rail ore cart carrying harvested crystal boulders was cataloged as hauler COLOSSUS" },
      { id: 9, word: "EMERALD", text: "to indicate safe walking paths through unmapped cave fissures miners spray paint marker arrows using an unmistakable EMERALD glow dye" },
      { id: 10, word: "BEDROCK", text: "the classified subterranean mineral extraction enterprise is officially designated across mining company dossiers as project BEDROCK" },
      { id: 11, word: "CAVERN", text: "ultrasonic sonar survey probes revealed that the densest vein of pure luminescent crystal ore is concentrated in deep CAVERN" },
      { id: 12, word: "VIBRATION", text: "the electronic geological monitor mounted on the borehole wall archived seismic VIBRATION event records" },
      { id: 13, word: "SETH", text: "overall site direction and underground safety evacuation protocols are commanded by veteran mining excavation supervisor SETH" },
      { id: 14, word: "AMETHYST", text: "the extraordinary high grade geode specimen harvested from the lower trench displays jagged clusters of lustrous raw AMETHYST" },
      { id: 15, word: "ALARM", text: "in the event of a catastrophic tunnel collapse or water breach miners are instructed to broadcast emergency warning ALARM" }
    ]
  },
  {
    rollNumber: "23/IT/167",
    normalizedRoll: "23IT167",
    themeTitle: "Jungle Ruins Biomechanical Reconnaissance Feed",
    facts: [
      { id: 1, word: "SPIDER", text: "field command confirmed that the eight legged biomechanical reconnaissance drone has been assigned tactical unit id SPIDER recon" },
      { id: 2, word: "CANOPY", text: "due to heavy monsoonal flash flooding along the river basin the forward scouting perimeter was moved to jungle CANOPY ruins" },
      { id: 3, word: "MAPPING", text: "drone acoustic MAPPING of the ancient overgrown temple entrance is scheduled to commence at first light" },
      { id: 4, word: "OUTPOST", text: "spare carbon fiber spider leg struts and optical camera sensors are cached inside weather sealed container OUTPOST" },
      { id: 5, word: "RECHARGE", text: "the digital keypad pin to unlock the drone RECHARGE station nestled in the banyan tree was programmed by engineering" },
      { id: 6, word: "SILVA", text: "the botanical taxonomy study of rare rainforest fungal bioluminescence was cataloged by field researcher SILVA" },
      { id: 7, word: "CHANNEL", text: "high frequency microwave telemetry transmissions through the dense jungle tree canopy must transmit across tactical CHANNEL" },
      { id: 8, word: "JAGUAR", text: "the rapid response scout quadcopter providing aerial radio relay over the rainforest was registered as drone JAGUAR" },
      { id: 9, word: "BAND", text: "to differentiate team survey stakes from background foliage in night vision stakes are marked with a reflective emerald BAND" },
      { id: 10, word: "JUNGLE", text: "the autonomous flora and ancient temple exploration operation has been formally titled operation JUNGLE canopy" },
      { id: 11, word: "QUADRANT", text: "micro drone radar scanning confirmed that the ancient subterranean temple burial vault is located inside map QUADRANT" },
      { id: 12, word: "FOOTAGE", text: "the drone thermal sensor memory card retrieved from the field contained recorded FOOTAGE sequences of nocturnal wildlife" },
      { id: 13, word: "DIEGO", text: "field reconnaissance coordination and drone telemetry monitoring is directed by veteran rainforest guide DIEGO" },
      { id: 14, word: "BRONZE", text: "the antique carved relic recovered from the stone altar features intricate weathered engravings cast in mossy BRONZE" },
      { id: 15, word: "FLARE", text: "should the scouting drone encounter hostile poachers or catastrophic battery failure it will fire its emergency distress FLARE" }
    ]
  },
  {
    rollNumber: "23/IT/178",
    normalizedRoll: "23IT178",
    themeTitle: "Floating Sky-Island Arcane Defense Chronicle",
    facts: [
      { id: 1, word: "CITADEL", text: "the high council confirmed that the levitating fortress island has officially been designated as sky CITADEL in aerial charts" },
      { id: 2, word: "CLOUD", text: "due to unpredictable arcane mana storms across the southern rift the fleet mooring dock was moved to CLOUD reach" },
      { id: 3, word: "RITUAL", text: "the RITUAL alignment of the central floating levitation crystal will occur during sunset twilight" },
      { id: 4, word: "TOWER", text: "ancient runic warding scrolls and gravity dampening catalysts are kept locked inside fortified observatory TOWER" },
      { id: 5, word: "RUNE", text: "the mystical door seal guarding the floating castle arcane library can only be opened with the numeric passkey RUNE" },
      { id: 6, word: "THERON", text: "the scholarly treatise on antigravity crystal dynamics and atmospheric levitation was inscribed by archmage THERON" },
      { id: 7, word: "TELEPATH", text: "long range psychic communications between aerial island watchtowers must tune to the mental frequency TELEPATH" },
      { id: 8, word: "FALCON", text: "the swift wooden celestial skiff carrying the council ambassadors through the clouds was identified as skiff FALCON" },
      { id: 9, word: "RIBBON", text: "to identify royal messenger skiffs approaching through the cloud veil vessels fly a fluttering azure RIBBON from the mast" },
      { id: 10, word: "AETHER", text: "the emergency magical defense mobilization to shield the floating island against storm winds is recorded as ritual AETHER" },
      { id: 11, word: "BASTION", text: "arcane surveyors confirmed that the most stable magical gravity resonance field is anchored within the perimeter of sky BASTION" },
      { id: 12, word: "SCROLLS", text: "the enchanted chest discovered inside the castle vault contained ancient SCROLLS detailing sacred levitation techniques" },
      { id: 13, word: "CORMAC", text: "defense of the upper sky docks and commanding the aerial skiff guard has been assigned to veteran fortress commander CORMAC" },
      { id: 14, word: "SAPPHIRE", text: "the ceremonial council talisman resting upon the throne cushion is forged with pure platinum and set with a glowing gilded SAPPHIRE" },
      { id: 15, word: "WARD", text: "in the dire event of an arcane crystal failure causing island altitude drop the high council will sound the magical alarm WARD" }
    ]
  },
  {
    rollNumber: "23/IT/180",
    normalizedRoll: "23IT180",
    themeTitle: "Antarctic Ice-Core Drilling Telemetry Record",
    facts: [
      { id: 1, word: "GLACIER", text: "polar mission control confirmed that the deep ice sheet thermal core drilling rig has been assigned project code GLACIER core" },
      { id: 2, word: "VOSTOK", text: "due to violent hundred knot winds blowing over the polar ice shelf the emergency snowcat shelter was shifted to VOSTOK trench" },
      { id: 3, word: "EXTRACTION", text: "the hydraulic core barrel EXTRACTION of ancient ice will take place during low wind window" },
      { id: 4, word: "SHELTER", text: "high torque thermal drill bits and cryogenic sample preservation cylinders are stored securely in insulated pod SHELTER" },
      { id: 5, word: "ARCHIVE", text: "the digital keypad security access code for the sub zero ice ARCHIVE freezer was updated by station security" },
      { id: 6, word: "NANSEN", text: "the definitive climatological study on prehistoric atmosphere composition was authored by senior researcher NANSEN" },
      { id: 7, word: "ANTENNA", text: "emergency radio contact with coastal icebreaker supply ships must transmit across high gain mast ANTENNA" },
      { id: 8, word: "BLIZZARD", text: "the heavy tracked snowcat vehicle dispatched to ferry researchers across the glacier was logged as snowcat BLIZZARD" },
      { id: 9, word: "PARKA", text: "to prevent whiteout disorientation during severe storms all researchers must wear a high visibility orange PARKA" },
      { id: 10, word: "POLARIS", text: "the international scientific expedition to drill through the polar ice cap is registered in science annals as expedition POLARIS" },
      { id: 11, word: "SECTOR", text: "ice penetrating radar confirmed that the thickest and most pristine undisturbed ancient ice strata lies beneath polar SECTOR" },
      { id: 12, word: "SAMPLES", text: "the sealed cryogenic cooler box delivered to the laboratory contained curated SAMPLES of prehistoric atmospheric gas" },
      { id: 13, word: "LARSEN", text: "overall polar station leadership and survival emergency protocols are directed by veteran arctic researcher LARSEN" },
      { id: 14, word: "PALEOCLIMATE", text: "the research core drilled from bedrock provides critical baseline measurements for the global PALEOCLIMATE database" },
      { id: 15, word: "MAYDAY", text: "in the event of generator heating failure or whiteout isolation the station radio must broadcast distress code MAYDAY" }
    ]
  },
  {
    rollNumber: "23/IT/206",
    normalizedRoll: "23IT206",
    themeTitle: "Kyoto Cyber-Ronin Perimeter Defense Dispatch",
    facts: [
      { id: 1, word: "RONIN", text: "cyber defense central command confirmed that the automated guardian chassis has been designated under the tactical callsign RONIN" },
      { id: 2, word: "GORGE", text: "due to radar blind spots across the western mountain stream the secondary patrol station was positioned inside bamboo GORGE" },
      { id: 3, word: "PATROL", text: "the infrared night sensor calibration and defensive perimeter sweep will begin before midnight PATROL cycle" },
      { id: 4, word: "ARMORY", text: "spare high frequency vibro blades and optical cloak batteries are stored in reinforced bunker ARMORY" },
      { id: 5, word: "CIPHER", text: "the biometric keypad access sequence to unlock the guardian maintenance bay was programmed with master CIPHER" },
      { id: 6, word: "KENSHIN", text: "the master tactical doctrine on perimeter energy shield deflection was authored by legendary defense strategist KENSHIN" },
      { id: 7, word: "BAND", text: "encrypted command dispatches between robotic sentry units must broadcast exclusively across high frequency radio BAND" },
      { id: 8, word: "CRUISER", text: "the heavy armored hover carrier transporting replacement perimeter sensors was designated as hover CRUISER" },
      { id: 9, word: "MEDALLION", text: "to authenticate friendly liaisons at the checkpoint sentry drones inspect an engraved copper dragon MEDALLION" },
      { id: 10, word: "SHOGUNATE", text: "the covert city defense and automated perimeter network is officially registered under codename protocol SHOGUNATE" },
      { id: 11, word: "BASTION", text: "perimeter sensor telemetry confirmed that the highest thermal efficiency barrier is generated around central BASTION" },
      { id: 12, word: "DIAGNOSTICS", text: "the tactical terminal recovered from the command post logged extensive DIAGNOSTICS files on power distribution" },
      { id: 13, word: "HANZO", text: "overall tactical defense leadership and guardian chassis combat authorization is commanded by veteran officer HANZO" },
      { id: 14, word: "PLATINUM", text: "the ceremonial crest mounted upon the guardian breastplate is cast from polished rustproof dark PLATINUM alloy" },
      { id: 15, word: "ALARM", text: "in the event of perimeter wall breach or energy grid failure all defensive sentries must trigger warning ALARM" }
    ]
  },
  {
    rollNumber: "23/IT/209",
    normalizedRoll: "23IT209",
    themeTitle: "Planetary Magma Extraction Plant Telemetry",
    facts: [
      { id: 1, word: "MAGMA", text: "geothermal planetary plant control confirmed that the primary basalt tap borer has received the designation MAGMA tap" },
      { id: 2, word: "CALDERA", text: "due to sudden lava overflows near the lower cooling ponds the primary control station was relocated to upper CALDERA rim" },
      { id: 3, word: "PRESSURE", text: "the geothermal steam PRESSURE release cycle is scheduled to open across main conduit valves" },
      { id: 4, word: "REFINERY", text: "heavy ceramic heat shields and replacement tungsten cooling pipes are stored inside armored industrial REFINERY" },
      { id: 5, word: "VALVE", text: "the emergency shutdown keypad combination controlling cooling fluid pumps was set to override master VALVE" },
      { id: 6, word: "VULCAN", text: "the thermodynamic calculation charts for magma energy conversion were authored by chief thermal engineer VULCAN" },
      { id: 7, word: "RADIO", text: "voice communications across the superheated caldera floor must transmit along high gain microwave RADIO link" },
      { id: 8, word: "CRAWLER", text: "the heavy heat resistant vehicle carrying molten mineral slag was logged on production schedules as hauler CRAWLER" },
      { id: 9, word: "SCARF", text: "to identify authorized technicians working near open lava vents all field engineers wear a protective reflective SCARF" },
      { id: 10, word: "INFERNO", text: "the maximum output geothermal power generation operation is officially known in plant records as project INFERNO" },
      { id: 11, word: "CONDUIT", text: "plant pressure gauges confirmed that the highest thermal energy flow is channeled through reinforced bedrock CONDUIT" },
      { id: 12, word: "GAUGES", text: "the control room master telemetry console recorded and verified active GAUGES monitoring subterranean volcanic pressure" },
      { id: 13, word: "MAGNUS", text: "onsite safety shutdown authority and lava flow diversion operations are directed by veteran operations chief MAGNUS" },
      { id: 14, word: "OBSIDIAN", text: "the volcanic rock samples extracted from the magma lake edge consist of heavy black nonporous crystalline OBSIDIAN" },
      { id: 15, word: "PURGE", text: "in the event of an imminent volcanic eruption or steam explosion plant operators must trigger emergency evacuation siren PURGE" }
    ]
  },
  {
    rollNumber: "23/ME/53",
    normalizedRoll: "23ME53",
    themeTitle: "1950s Lunar Base Rocket Gantry Launch Log",
    facts: [
      { id: 1, word: "GANTRY", text: "lunar colony command confirmed that the heavy riveted steel launch tower has received the flight code lunar GANTRY" },
      { id: 2, word: "CRATER", text: "due to meteorite dust showers on the northern plains the lunar surface rover expedition route was routed via tranquility CRATER" },
      { id: 3, word: "IGNITION", text: "liquid oxygen propellant fueling and rocket engine IGNITION checks are scheduled to conclude before flight launch" },
      { id: 4, word: "HANGAR", text: "spare vacuum tube electronics and analog computing units are secured in pressurized lunar habitat HANGAR" },
      { id: 5, word: "ROTARY", text: "the mechanical ROTARY combination code for the airlock hatch leading to the rocket launch pad was updated by crew" },
      { id: 6, word: "ALDRIN", text: "the trajectory calculations for transearth injection were calculated and verified by senior rocket flight master ALDRIN" },
      { id: 7, word: "FREQUENCY", text: "ground to space analog communications between the moonbase and the rocket cockpit must tune to vhf radio FREQUENCY" },
      { id: 8, word: "APOLLO", text: "the balloon tired lunar surface transport truck transporting astronaut flight crew was designated as rover APOLLO" },
      { id: 9, word: "PATCH", text: "astronaut flight suits designed for lunar eva are distinguished by a retroreflective silver PATCH sewn onto the left chest" },
      { id: 10, word: "SELENOLOGY", text: "the historical lunar mining and rocket launch program is officially titled across state documents as mission SELENOLOGY" },
      { id: 11, word: "TRENCH", text: "seismic monitors on the lunar surface confirmed that the subterranean launch silo blast conduit is cut into bedrock TRENCH" },
      { id: 12, word: "TRANSCRIPTS", text: "the punch card flight computer located inside the rocket cabin processed and stored validated TRANSCRIPTS of telemetry data" },
      { id: 13, word: "GORDON", text: "chief commander of the lunar rocket launch and spacecraft command duties are assigned to veteran test pilot GORDON" },
      { id: 14, word: "STEEL", text: "the rocket aerodynamic skin plating is constructed from heavy sheets of hand riveted brushed industrial STEEL" },
      { id: 15, word: "SIREN", text: "in the event of an engine abort or launchpad fire the gantry crew will sound emergency lunar distress SIREN" }
    ]
  },
  {
    rollNumber: "23/ME/281",
    normalizedRoll: "23ME281",
    themeTitle: "Overgrown Metropolis Rooftop Colony Journal",
    facts: [
      { id: 1, word: "COLONY", text: "rooftop community council confirmed that the salvaged skyscraper garden settlement has been named eden COLONY" },
      { id: 2, word: "SUMMIT", text: "due to overgrown jungle ivy blocking the lower stairwells the primary rainwater harvesting barrels were shifted to metro SUMMIT" },
      { id: 3, word: "WATERING", text: "the daily solar battery charge inspection and community garden WATERING starts as the noon sun crests" },
      { id: 4, word: "GREENHOUSE", text: "salvaged automobile windshields and steel reinforcement bars for the shelter are cached in storage room GREENHOUSE" },
      { id: 5, word: "PANTRY", text: "the heavy padlocked iron gate securing the community rooftop PANTRY can be unlocked with the master key" },
      { id: 6, word: "MAYA", text: "the botanical survival handbook detailing medicinal herbs growing on high rooftops was compiled by community leader MAYA" },
      { id: 7, word: "CITIZEN", text: "citizen band radio communication between neighboring skyscraper settlements transmits on emergency CITIZEN band" },
      { id: 8, word: "PULLEY", text: "the makeshift bicycle powered cargo winch hoisting supplies from street level was cataloged as rooftop PULLEY" },
      { id: 9, word: "DENIM", text: "to identify scavengers returning from the ruined streets below scouts display a distinctive blue DENIM patch on their jackets" },
      { id: 10, word: "SOLARIS", text: "the mutual aid rooftop survival and agricultural pact is recorded across survivor groups under the banner community SOLARIS" },
      { id: 11, word: "PARAPET", text: "wind energy surveys confirmed that the highest steady gusts for the tin blade wind turbines blow across western PARAPET" },
      { id: 12, word: "JOURNALS", text: "the survivor weather station logbook kept beside the water barrel recorded detailed JOURNALS of rainfall data" },
      { id: 13, word: "JONAS", text: "perimeter defense and lookout watch duty across the skyscraper parapets is supervised by veteran scavenger JONAS" },
      { id: 14, word: "RUSTED", text: "the blades of the homemade rooftop wind turbine were crafted out of salvaged sheets of weathered RUSTED tin" },
      { id: 15, word: "BEACON", text: "in the event of structural collapse or violent storm the rooftop colony will ignite emergency rooftop signal BEACON" }
    ]
  },
  {
    rollNumber: "23/SE/85",
    normalizedRoll: "23SE85",
    themeTitle: "Deep-Space Quantum Dilution Computer Terminal",
    facts: [
      { id: 1, word: "QUANTUM", text: "central deep space laboratory operations confirmed that the main dilution refrigerator computing core has received the code QUANTUM" },
      { id: 2, word: "NEBULA", text: "due to cosmic ray bursts detected in the forward sensor array the primary optical observation post was shifted to NEBULA cluster" },
      { id: 3, word: "COOLING", text: "the sub kelvin laser COOLING cycle to drop qubits to fifteen millikelvin begins during primary cycle" },
      { id: 4, word: "CHAMBER", text: "high purity liquid helium vacuum flasks and superconducting coaxial cables are stored inside pressurized laboratory CHAMBER" },
      { id: 5, word: "OVERRIDE", text: "the digital cryptographic key to trigger the magnetic isolation door OVERRIDE was programmed by lab security" },
      { id: 6, word: "HEISENBERG", text: "the groundbreaking theorem on topological quantum error correction was proven and published by lead scientist HEISENBERG" },
      { id: 7, word: "MICROWAVE", text: "direct qubit state telemetry transmissions with the quantum entanglement bridge must transmit on high frequency MICROWAVE" },
      { id: 8, word: "VOYAGER", text: "the automated deep space drone probe inspecting external quantum antenna arrays was logged as probe VOYAGER" },
      { id: 9, word: "WRAP", text: "to identify critical high voltage superconducting power conduits in the dark room cables are jacketed with a violet cable WRAP" },
      { id: 10, word: "ENTANGLEMENT", text: "the classified quantum supremacy computation initiative has been officially registered under codename protocol ENTANGLEMENT" },
      { id: 11, word: "MANIFOLD", text: "telemetry monitors confirmed that the lowest thermal decoherence and purest quantum state exist within quantum MANIFOLD" },
      { id: 12, word: "STATES", text: "the quantum register diagnostic readout terminal stored and validated distinct STATES of superposition data" },
      { id: 13, word: "DIRAC", text: "operational control of the dilution chandelier and quantum qubit initialization is commanded by chief technician DIRAC" },
      { id: 14, word: "PALLADIUM", text: "the high conductivity tiered plates of the quantum dilution chandelier are electroplated with lustrous PALLADIUM" },
      { id: 15, word: "REBOOT", text: "if the cryogenic refrigeration system loses vacuum pressure or suffers a thermal quench the computer will trigger system REBOOT" }
    ]
  }
];

// 1. Validate all datasets
let totalErrors = 0;
datasets.forEach(d => {
  if (d.facts.length !== 15) {
    console.error(`Dataset ${d.normalizedRoll} has ${d.facts.length} facts instead of 15!`);
    totalErrors++;
  }
  d.facts.forEach(f => {
    // Check punctuation
    if (/[^\w\s]/.test(f.text)) {
      console.error(`Punctuation found in ${d.normalizedRoll} #${f.id}:`, f.text);
      totalErrors++;
    }
    // Check capitalization
    const words = f.text.split(" ").filter(Boolean);
    const upperWords = words.filter(w => w === w.toUpperCase() && /[A-Z]/.test(w));
    if (upperWords.length !== 1) {
      console.error(`Expected exactly 1 uppercase word in ${d.normalizedRoll} #${f.id}, found ${upperWords.length}:`, upperWords);
      totalErrors++;
    } else if (upperWords[0] !== f.word) {
      console.error(`Mismatch in ${d.normalizedRoll} #${f.id}: found ${upperWords[0]}, expected ${f.word}`);
      totalErrors++;
    }
  });
});

if (totalErrors > 0) {
  console.error(`Validation failed with ${totalErrors} errors.`);
  process.exit(1);
}
console.log("All 15 datasets validated! 0 punctuation marks, exactly 1 capitalized word each.");

// 2. Generate lib/lstmFacts.ts
const factsCode = `export interface VerboseStoryFact {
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

export const ROSTER_LSTM_DATASETS: StudentLstmDataset[] = ${JSON.stringify(
  datasets.map(d => ({
    rollNumber: d.rollNumber,
    normalizedRoll: d.normalizedRoll,
    themeTitle: d.themeTitle,
    facts: d.facts.map(f => ({
      id: f.id,
      label: "Intel Item " + f.id,
      verboseText: f.text
    }))
  })),
  null,
  2
)};

export const DEFAULT_LSTM_DATASET: StudentLstmDataset = ROSTER_LSTM_DATASETS[4]; // Default to Cyberpunk dataset

export function getStudentLstmDataset(rollNumber: string): StudentLstmDataset {
  if (!rollNumber) return DEFAULT_LSTM_DATASET;
  const clean = rollNumber.replace(/[\\/\\-\\s]/g, "").toUpperCase();
  const found = ROSTER_LSTM_DATASETS.find(
    (d) => d.normalizedRoll === clean || d.rollNumber.toUpperCase() === rollNumber.trim().toUpperCase()
  );
  return found || {
    ...DEFAULT_LSTM_DATASET,
    rollNumber,
  };
}

export const VERBOSE_STORY_FACTS = DEFAULT_LSTM_DATASET.facts;
export const TARGET_FACTS = DEFAULT_LSTM_DATASET.facts.map((f) => ({
  id: f.id,
  fact: f.label,
}));
`;

fs.writeFileSync(path.join(__dirname, "..", "lib", "lstmFacts.ts"), factsCode, "utf8");
console.log("Updated lib/lstmFacts.ts successfully.");

// 3. Generate lib/lstmRubrics.server.ts
const rubricsRecord = {};
datasets.forEach(d => {
  rubricsRecord[d.normalizedRoll] = d.facts.map(f => ({
    id: f.id,
    label: "Intel Item " + f.id,
    keyPhrases: [f.word.toLowerCase()]
  }));
});

const rubricsCode = `/**
 * Server-Side LSTM Evaluation Rubrics and Secret Keyphrases.
 * This file is STRICTLY SERVER-ONLY.
 * NEVER import this file into any 'use client' component or client-accessible bundle!
 */

export interface ServerFactRubric {
  id: number;
  label: string;
  keyPhrases: string[];
}

export const SERVER_LSTM_RUBRICS: Record<string, ServerFactRubric[]> = ${JSON.stringify(
  rubricsRecord,
  null,
  2
)};

export function getServerLstmRubrics(rollNumber: string): ServerFactRubric[] {
  if (!rollNumber) return SERVER_LSTM_RUBRICS["23IT143"] || [];
  const clean = rollNumber.replace(/[/\\-\\s]/g, "").toUpperCase();
  return SERVER_LSTM_RUBRICS[clean] || SERVER_LSTM_RUBRICS["23IT143"] || [];
}
`;

fs.writeFileSync(path.join(__dirname, "..", "lib", "lstmRubrics.server.ts"), rubricsCode, "utf8");
console.log("Updated lib/lstmRubrics.server.ts successfully.");
