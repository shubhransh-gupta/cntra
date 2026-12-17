// Weapons & 10-Sector Galuga Archipelago Campaign Levels for Contra: Vanguard (2633 AD)

export const WEAPONS = {
  pulse: {
    id: 'pulse',
    code: 'M',
    name: 'Pulse Rifle',
    color: '#00e5ff',
    fireRate: 7.5,
    damage: 18,
    speed: 940,
    ammo: Infinity,
    desc: 'Standard-issue rapid-fire plasma carbine with unlimited ammo.'
  },
  spread: {
    id: 'spread',
    code: 'S',
    name: 'Spread Gun',
    color: '#ff3d5a',
    fireRate: 4.4,
    damage: 14,
    speed: 840,
    ammo: 65,
    desc: '5-way wide-arc plasma salvo that shreds squads and aerial drones.'
  },
  laser: {
    id: 'laser',
    code: 'L',
    name: 'Hyper Laser',
    color: '#a855f7',
    fireRate: 3.2,
    damage: 44,
    speed: 1480,
    ammo: 36,
    desc: 'High-velocity piercing energy beam that cuts through multiple targets.'
  },
  homing: {
    id: 'homing',
    code: 'H',
    name: 'Homing Missiles',
    color: '#facc15',
    fireRate: 3.8,
    damage: 32,
    speed: 680,
    ammo: 42,
    desc: 'Smart micro-missiles that lock on and curve toward nearby threats.'
  },
  flame: {
    id: 'flame',
    code: 'F',
    name: 'Plasma Flame',
    color: '#ff7a18',
    fireRate: 12.0,
    damage: 11,
    speed: 520,
    ammo: 120,
    desc: 'Continuous close-range plasma stream with searing splash damage.'
  }
};

export const LEVELS = [
  // =========================================================================
  // SECTOR 01 — GALUGA JUNGLE DROP
  // =========================================================================
  {
    id: 1,
    code: 'SECTOR 01',
    name: 'Galuga Jungle Drop',
    subtitle: 'Operation Vanguard Landing',
    briefing:
      '2633 AD. Red Falcon vanguard forces have fortified the Galuga Archipelago perimeter. Drop into the outer jungle canopy and punch through the Iron Bastion.',
    objective: 'Infiltrate the jungle perimeter and destroy the Iron Bastion Wall.',
    biome: 'jungle',
    palette: {
      skyTop: '#06151c',
      skyBottom: '#113a36',
      bgFar: '#0b2524',
      bgMid: '#123e33',
      ground: '#1d2d24',
      groundTop: '#2dd4bf',
      accent: '#22d3ee',
      hazard: '#f97316'
    },
    length: 3400,
    groundY: 560,
    iceFriction: false,
    platforms: [
      { x: 360, y: 460, w: 180, h: 18, type: 'oneway' },
      { x: 600, y: 360, w: 160, h: 18, type: 'oneway' },
      { x: 840, y: 460, w: 220, h: 18, type: 'oneway', bridge: true },
      { x: 1120, y: 548, w: 120, h: 14, type: 'hazard' },
      { x: 1100, y: 440, w: 160, h: 18, type: 'oneway' },
      { x: 1360, y: 460, w: 190, h: 18, type: 'oneway' },
      { x: 1610, y: 355, w: 180, h: 18, type: 'oneway' },
      { x: 1860, y: 455, w: 240, h: 18, type: 'oneway', bridge: true },
      { x: 2140, y: 355, w: 170, h: 18, type: 'oneway' },
      // Boss arena platforms (length - 950 = 2450)
      { x: 2540, y: 455, w: 170, h: 18, type: 'oneway' },
      { x: 2780, y: 355, w: 170, h: 18, type: 'oneway' }
    ],
    spawns: [
      { x: 440, y: 560, type: 'trooper', patrol: 120 },
      { x: 660, y: 360, type: 'sniper' },
      { x: 760, y: 560, type: 'trooper', patrol: 140 },
      { x: 930, y: 460, type: 'trooper', patrol: 100 },
      { x: 1180, y: 280, type: 'drone', patrol: 140 },
      { x: 1430, y: 560, type: 'heavy', patrol: 80 },
      { x: 1690, y: 355, type: 'turret' },
      { x: 1940, y: 560, type: 'trooper', patrol: 150 },
      { x: 2040, y: 260, type: 'drone', patrol: 150 },
      { x: 2220, y: 355, type: 'sniper' },
      { x: 2320, y: 560, type: 'trooper', patrol: 100 }
    ],
    pickups: [
      { x: 450, y: 420, kind: 'weapon', weapon: 'spread' },
      { x: 1180, y: 400, kind: 'shield' },
      { x: 1690, y: 315, kind: 'weapon', weapon: 'laser' },
      { x: 2220, y: 315, kind: 'overdrive' },
      { x: 2590, y: 415, kind: 'weapon', weapon: 'spread' }
    ],
    boss: {
      name: 'Iron Bastion Wall',
      title: 'Sector 01 Defense Gate',
      hp: 950,
      x: 3180,
      y: 380,
      type: 'iron_bastion',
      color: '#ef4444',
      phases: 2
    }
  },

  // =========================================================================
  // SECTOR 02 — WATERFALL ASCENT
  // =========================================================================
  {
    id: 2,
    code: 'SECTOR 02',
    name: 'Waterfall Ascent',
    subtitle: 'Hydro-Dam Cliffside',
    briefing:
      'Red Falcon draws hydro-power from the Galuga Cascades. Scale the misty cliffside platforms and neutralize the Goliath-X Hydro-Mech guarding the sluice.',
    objective: 'Ascend the waterfall ledges and defeat Goliath-X Hydro-Mech.',
    biome: 'waterfall',
    palette: {
      skyTop: '#07172b',
      skyBottom: '#0f395e',
      bgFar: '#0a2540',
      bgMid: '#12466e',
      ground: '#1a2d3d',
      groundTop: '#38bdf8',
      accent: '#00e5ff',
      hazard: '#0ea5e9'
    },
    length: 3600,
    groundY: 560,
    iceFriction: false,
    platforms: [
      { x: 340, y: 460, w: 170, h: 18, type: 'oneway' },
      { x: 560, y: 360, w: 180, h: 18, type: 'oneway' },
      { x: 800, y: 260, w: 170, h: 18, type: 'oneway' },
      { x: 1030, y: 360, w: 170, h: 18, type: 'moving', dx: 110, dy: 0, speed: 1.5 },
      { x: 1320, y: 455, w: 190, h: 18, type: 'oneway' },
      { x: 1560, y: 548, w: 130, h: 14, type: 'hazard' },
      { x: 1545, y: 450, w: 160, h: 18, type: 'oneway' },
      { x: 1780, y: 355, w: 180, h: 18, type: 'oneway' },
      { x: 2020, y: 450, w: 160, h: 18, type: 'moving', dx: 0, dy: 80, speed: 1.6 },
      { x: 2260, y: 360, w: 200, h: 18, type: 'oneway' },
      // Boss arena (length - 950 = 2650)
      { x: 2740, y: 455, w: 170, h: 18, type: 'oneway' },
      { x: 2980, y: 355, w: 180, h: 18, type: 'oneway' }
    ],
    spawns: [
      { x: 420, y: 460, type: 'trooper', patrol: 90 },
      { x: 640, y: 360, type: 'sniper' },
      { x: 880, y: 260, type: 'turret' },
      { x: 960, y: 560, type: 'crawler', patrol: 160 },
      { x: 1240, y: 240, type: 'drone', patrol: 140 },
      { x: 1400, y: 455, type: 'trooper', patrol: 110 },
      { x: 1620, y: 260, type: 'jetpack', patrol: 140 },
      { x: 1860, y: 355, type: 'heavy', patrol: 70 },
      { x: 2140, y: 560, type: 'trooper', patrol: 150 },
      { x: 2350, y: 360, type: 'sniper' },
      { x: 2500, y: 560, type: 'crawler', patrol: 120 }
    ],
    pickups: [
      { x: 640, y: 320, kind: 'weapon', weapon: 'homing' },
      { x: 1400, y: 415, kind: 'shield' },
      { x: 1860, y: 315, kind: 'weapon', weapon: 'spread' },
      { x: 2350, y: 320, kind: 'overdrive' },
      { x: 2810, y: 415, kind: 'weapon', weapon: 'homing' }
    ],
    boss: {
      name: 'Goliath-X Hydro-Mech',
      title: 'Amphibious Assault Walker',
      hp: 1200,
      x: 3360,
      y: 410,
      type: 'goliath_x',
      color: '#38bdf8',
      phases: 2
    }
  },

  // =========================================================================
  // SECTOR 03 — OUTER BASE BREACH
  // =========================================================================
  {
    id: 3,
    code: 'SECTOR 03',
    name: 'Outer Base Breach',
    subtitle: 'Automated Defense Perimeter',
    briefing:
      'Beyond the falls lies Red Falcon’s armored outer fortress. Watch for automated laser turrets and breach the Aegis Core vault.',
    objective: 'Fight through the armored courtyard and shatter the Aegis Core.',
    biome: 'base',
    palette: {
      skyTop: '#12131c',
      skyBottom: '#23283d',
      bgFar: '#181c2c',
      bgMid: '#242b42',
      ground: '#262b36',
      groundTop: '#94a3b8',
      accent: '#f43f5e',
      hazard: '#ef4444'
    },
    length: 3750,
    groundY: 560,
    iceFriction: false,
    platforms: [
      { x: 380, y: 460, w: 180, h: 20, type: 'solid' },
      { x: 640, y: 365, w: 180, h: 18, type: 'oneway' },
      { x: 900, y: 460, w: 190, h: 18, type: 'oneway' },
      { x: 1160, y: 548, w: 120, h: 14, type: 'hazard' },
      { x: 1140, y: 445, w: 160, h: 18, type: 'oneway' },
      { x: 1380, y: 350, w: 190, h: 18, type: 'oneway' },
      { x: 1640, y: 455, w: 200, h: 20, type: 'solid' },
      { x: 1920, y: 360, w: 160, h: 18, type: 'moving', dx: 120, dy: 0, speed: 1.7 },
      { x: 2220, y: 455, w: 180, h: 18, type: 'oneway' },
      { x: 2480, y: 360, w: 160, h: 18, type: 'oneway' },
      // Boss arena (length - 950 = 2800)
      { x: 2880, y: 455, w: 180, h: 18, type: 'oneway' },
      { x: 3120, y: 355, w: 180, h: 18, type: 'oneway' }
    ],
    spawns: [
      { x: 460, y: 460, type: 'turret' },
      { x: 720, y: 560, type: 'trooper', patrol: 140 },
      { x: 980, y: 460, type: 'sniper' },
      { x: 1180, y: 240, type: 'drone', patrol: 160 },
      { x: 1460, y: 350, type: 'turret' },
      { x: 1740, y: 455, type: 'heavy', patrol: 90 },
      { x: 1880, y: 560, type: 'crawler', patrol: 160 },
      { x: 2100, y: 250, type: 'jetpack', patrol: 130 },
      { x: 2300, y: 455, type: 'trooper', patrol: 120 },
      { x: 2550, y: 360, type: 'sniper' },
      { x: 2660, y: 560, type: 'heavy', patrol: 80 }
    ],
    pickups: [
      { x: 720, y: 325, kind: 'weapon', weapon: 'laser' },
      { x: 1210, y: 405, kind: 'shield' },
      { x: 1740, y: 415, kind: 'weapon', weapon: 'flame' },
      { x: 2550, y: 320, kind: 'overdrive' },
      { x: 2960, y: 415, kind: 'weapon', weapon: 'laser' }
    ],
    boss: {
      name: 'Aegis Core',
      title: 'Fortress Shield Matrix',
      hp: 1450,
      x: 3510,
      y: 360,
      type: 'aegis_core',
      color: '#f43f5e',
      phases: 2
    }
  },

  // =========================================================================
  // SECTOR 04 — SNOWFIELD OUTPOST
  // =========================================================================
  {
    id: 4,
    code: 'SECTOR 04',
    name: 'Snowfield Outpost',
    subtitle: 'Sub-Zero Tundra Assault',
    briefing:
      'High-altitude blizzards coat the northern ridge in slick ice. Keep your footing on frozen ground and bring down the Frostbite Walker.',
    objective: 'Cross the icy ridge and destroy the Frostbite Walker.',
    biome: 'snow',
    palette: {
      skyTop: '#0d1b2a',
      skyBottom: '#335c81',
      bgFar: '#1b3a57',
      bgMid: '#2d5a7b',
      ground: '#1e3448',
      groundTop: '#bae6fd',
      accent: '#7dd3fc',
      hazard: '#38bdf8'
    },
    length: 3900,
    groundY: 560,
    iceFriction: true,
    platforms: [
      { x: 350, y: 460, w: 190, h: 18, type: 'oneway' },
      { x: 610, y: 360, w: 170, h: 18, type: 'oneway' },
      { x: 860, y: 455, w: 180, h: 18, type: 'moving', dx: 100, dy: 0, speed: 1.5 },
      { x: 1180, y: 360, w: 190, h: 18, type: 'oneway' },
      { x: 1440, y: 460, w: 200, h: 18, type: 'oneway' },
      { x: 1710, y: 548, w: 130, h: 14, type: 'hazard' },
      { x: 1700, y: 445, w: 150, h: 18, type: 'oneway' },
      { x: 1930, y: 350, w: 180, h: 18, type: 'oneway' },
      { x: 2190, y: 450, w: 180, h: 18, type: 'moving', dx: 0, dy: 75, speed: 1.5 },
      { x: 2450, y: 360, w: 210, h: 18, type: 'oneway' },
      // Boss arena (length - 950 = 2950)
      { x: 3040, y: 455, w: 180, h: 18, type: 'oneway' },
      { x: 3280, y: 355, w: 180, h: 18, type: 'oneway' }
    ],
    spawns: [
      { x: 440, y: 560, type: 'trooper', patrol: 140 },
      { x: 690, y: 360, type: 'sniper' },
      { x: 1020, y: 560, type: 'crawler', patrol: 160 },
      { x: 1260, y: 360, type: 'turret' },
      { x: 1520, y: 460, type: 'trooper', patrol: 120 },
      { x: 1620, y: 240, type: 'drone', patrol: 150 },
      { x: 2010, y: 350, type: 'heavy', patrol: 80 },
      { x: 2280, y: 230, type: 'jetpack', patrol: 140 },
      { x: 2540, y: 360, type: 'sniper' },
      { x: 2740, y: 560, type: 'heavy', patrol: 90 }
    ],
    pickups: [
      { x: 440, y: 420, kind: 'weapon', weapon: 'flame' },
      { x: 1260, y: 320, kind: 'shield' },
      { x: 2010, y: 310, kind: 'weapon', weapon: 'homing' },
      { x: 2540, y: 320, kind: 'overdrive' },
      { x: 3120, y: 415, kind: 'weapon', weapon: 'spread' }
    ],
    boss: {
      name: 'Frostbite Walker',
      title: 'Cryo-Artillery Strider',
      hp: 1700,
      x: 3660,
      y: 410,
      type: 'frostbite_walker',
      color: '#7dd3fc',
      phases: 2
    }
  },

  // =========================================================================
  // SECTOR 05 — ENERGY ZONE REACTOR
  // =========================================================================
  {
    id: 5,
    code: 'SECTOR 05',
    name: 'Energy Zone Reactor',
    subtitle: 'Plasma Conduit Core',
    briefing:
      'Red Falcon’s geothermal plasma plant powers the entire island defense grid. Dodge superheated plasma vents and overload the Reactor Sentinel.',
    objective: 'Navigate the plasma conduits and destroy the Reactor Sentinel.',
    biome: 'reactor',
    palette: {
      skyTop: '#190a24',
      skyBottom: '#3c1452',
      bgFar: '#260d36',
      bgMid: '#43175e',
      ground: '#24182e',
      groundTop: '#e879f9',
      accent: '#f0abfc',
      hazard: '#f59e0b'
    },
    length: 4050,
    groundY: 560,
    iceFriction: false,
    platforms: [
      { x: 360, y: 460, w: 170, h: 18, type: 'oneway' },
      { x: 600, y: 548, w: 120, h: 14, type: 'hazard' },
      { x: 580, y: 445, w: 160, h: 18, type: 'oneway' },
      { x: 820, y: 350, w: 170, h: 18, type: 'oneway' },
      { x: 1060, y: 450, w: 180, h: 18, type: 'moving', dx: 120, dy: 0, speed: 1.8 },
      { x: 1380, y: 355, w: 180, h: 18, type: 'oneway' },
      { x: 1640, y: 548, w: 130, h: 14, type: 'hazard' },
      { x: 1630, y: 450, w: 160, h: 18, type: 'oneway' },
      { x: 1880, y: 350, w: 180, h: 18, type: 'oneway' },
      { x: 2140, y: 250, w: 160, h: 18, type: 'oneway' },
      { x: 2380, y: 360, w: 180, h: 18, type: 'moving', dx: 0, dy: 90, speed: 1.7 },
      { x: 2660, y: 455, w: 200, h: 18, type: 'oneway' },
      // Boss arena (length - 950 = 3100)
      { x: 3190, y: 455, w: 180, h: 18, type: 'oneway' },
      { x: 3440, y: 350, w: 180, h: 18, type: 'oneway' }
    ],
    spawns: [
      { x: 440, y: 560, type: 'trooper', patrol: 120 },
      { x: 890, y: 350, type: 'turret' },
      { x: 1000, y: 240, type: 'drone', patrol: 150 },
      { x: 1460, y: 355, type: 'sniper' },
      { x: 1540, y: 560, type: 'heavy', patrol: 80 },
      { x: 1960, y: 350, type: 'turret' },
      { x: 2210, y: 250, type: 'sniper' },
      { x: 2340, y: 560, type: 'crawler', patrol: 150 },
      { x: 2540, y: 240, type: 'jetpack', patrol: 150 },
      { x: 2750, y: 455, type: 'heavy', patrol: 90 },
      { x: 2920, y: 560, type: 'trooper', patrol: 120 }
    ],
    pickups: [
      { x: 660, y: 405, kind: 'weapon', weapon: 'laser' },
      { x: 1460, y: 315, kind: 'shield' },
      { x: 2210, y: 210, kind: 'weapon', weapon: 'homing' },
      { x: 2750, y: 415, kind: 'overdrive' },
      { x: 3270, y: 415, kind: 'weapon', weapon: 'spread' }
    ],
    boss: {
      name: 'Reactor Sentinel',
      title: 'Overcharged Plasma Guardian',
      hp: 1950,
      x: 3810,
      y: 350,
      type: 'reactor_sentinel',
      color: '#e879f9',
      phases: 3
    }
  },

  // =========================================================================
  // SECTOR 06 — HANGAR & SKYBRIDGE
  // =========================================================================
  {
    id: 6,
    code: 'SECTOR 06',
    name: 'Hangar & Skybridge',
    subtitle: 'High-Altitude Airfield',
    briefing:
      'Cut across the high-altitude orbital skybridge where Red Falcon launches its air fleet. Intercept the Valkyrie Red Gunship before takeoff.',
    objective: 'Cross the skybridge catwalks and shoot down Valkyrie Red Gunship.',
    biome: 'skybridge',
    palette: {
      skyTop: '#0b1026',
      skyBottom: '#312e81',
      bgFar: '#1e1b4b',
      bgMid: '#3730a3',
      ground: '#1f2937',
      groundTop: '#818cf8',
      accent: '#fb7185',
      hazard: '#f43f5e'
    },
    length: 4200,
    groundY: 560,
    iceFriction: false,
    platforms: [
      { x: 360, y: 455, w: 180, h: 18, type: 'oneway' },
      { x: 610, y: 355, w: 170, h: 18, type: 'moving', dx: 120, dy: 0, speed: 1.8 },
      { x: 920, y: 455, w: 190, h: 18, type: 'oneway' },
      { x: 1180, y: 350, w: 180, h: 18, type: 'oneway' },
      { x: 1440, y: 245, w: 170, h: 18, type: 'oneway' },
      { x: 1700, y: 350, w: 180, h: 18, type: 'moving', dx: 130, dy: 0, speed: 1.9 },
      { x: 2020, y: 455, w: 200, h: 18, type: 'oneway' },
      { x: 2300, y: 548, w: 130, h: 14, type: 'hazard' },
      { x: 2290, y: 445, w: 160, h: 18, type: 'oneway' },
      { x: 2540, y: 350, w: 190, h: 18, type: 'oneway' },
      { x: 2810, y: 455, w: 180, h: 18, type: 'oneway' },
      // Boss arena (length - 950 = 3250)
      { x: 3340, y: 455, w: 180, h: 18, type: 'oneway' },
      { x: 3600, y: 350, w: 180, h: 18, type: 'oneway' },
      { x: 3860, y: 455, w: 160, h: 18, type: 'oneway' }
    ],
    spawns: [
      { x: 450, y: 455, type: 'trooper', patrol: 100 },
      { x: 760, y: 220, type: 'jetpack', patrol: 150 },
      { x: 1000, y: 560, type: 'heavy', patrol: 100 },
      { x: 1260, y: 350, type: 'turret' },
      { x: 1520, y: 245, type: 'sniper' },
      { x: 1840, y: 220, type: 'drone', patrol: 160 },
      { x: 2110, y: 455, type: 'trooper', patrol: 120 },
      { x: 2440, y: 220, type: 'jetpack', patrol: 160 },
      { x: 2630, y: 350, type: 'turret' },
      { x: 2900, y: 560, type: 'heavy', patrol: 90 },
      { x: 3060, y: 240, type: 'drone', patrol: 140 }
    ],
    pickups: [
      { x: 1000, y: 415, kind: 'weapon', weapon: 'homing' },
      { x: 1520, y: 205, kind: 'overdrive' },
      { x: 2110, y: 415, kind: 'shield' },
      { x: 2630, y: 310, kind: 'weapon', weapon: 'laser' },
      { x: 3420, y: 415, kind: 'weapon', weapon: 'homing' }
    ],
    boss: {
      name: 'Valkyrie Red Gunship',
      title: 'Orbital Strike Carrier',
      hp: 2200,
      x: 3920,
      y: 260,
      type: 'valkyrie_red',
      color: '#fb7185',
      phases: 3
    }
  },

  // =========================================================================
  // SECTOR 07 — SUBTERRANEAN LAB
  // =========================================================================
  {
    id: 7,
    code: 'SECTOR 07',
    name: 'Subterranean Lab',
    subtitle: 'Xeno-Genetics Vault',
    briefing:
      'Deep beneath the hangar lies Red Falcon’s forbidden bio-engineering facility. Purge the containment chambers and terminate Chimera-07.',
    objective: 'Breach the bio-containment lab and destroy Chimera-07 Bio-Warden.',
    biome: 'lab',
    palette: {
      skyTop: '#061a14',
      skyBottom: '#133a2d',
      bgFar: '#0a261d',
      bgMid: '#154736',
      ground: '#182b24',
      groundTop: '#34d399',
      accent: '#10b981',
      hazard: '#84cc16'
    },
    length: 4300,
    groundY: 560,
    iceFriction: false,
    platforms: [
      { x: 360, y: 455, w: 180, h: 18, type: 'oneway' },
      { x: 620, y: 355, w: 180, h: 18, type: 'oneway' },
      { x: 880, y: 548, w: 120, h: 14, type: 'hazard' },
      { x: 865, y: 445, w: 150, h: 18, type: 'oneway' },
      { x: 1100, y: 350, w: 180, h: 18, type: 'oneway' },
      { x: 1360, y: 455, w: 200, h: 20, type: 'solid' },
      { x: 1640, y: 355, w: 170, h: 18, type: 'moving', dx: 120, dy: 0, speed: 1.9 },
      { x: 1960, y: 455, w: 180, h: 18, type: 'oneway' },
      { x: 2220, y: 548, w: 130, h: 14, type: 'hazard' },
      { x: 2210, y: 445, w: 150, h: 18, type: 'oneway' },
      { x: 2440, y: 350, w: 180, h: 18, type: 'oneway' },
      { x: 2700, y: 455, w: 200, h: 18, type: 'oneway' },
      { x: 2980, y: 355, w: 170, h: 18, type: 'oneway' },
      // Boss arena (length - 950 = 3350)
      { x: 3440, y: 455, w: 180, h: 18, type: 'oneway' },
      { x: 3700, y: 350, w: 180, h: 18, type: 'oneway' }
    ],
    spawns: [
      { x: 440, y: 560, type: 'crawler', patrol: 150 },
      { x: 700, y: 355, type: 'sniper' },
      { x: 1020, y: 240, type: 'drone', patrol: 150 },
      { x: 1180, y: 350, type: 'turret' },
      { x: 1460, y: 455, type: 'heavy', patrol: 90 },
      { x: 1760, y: 560, type: 'crawler', patrol: 160 },
      { x: 2040, y: 455, type: 'trooper', patrol: 120 },
      { x: 2360, y: 230, type: 'jetpack', patrol: 140 },
      { x: 2520, y: 350, type: 'sniper' },
      { x: 2800, y: 455, type: 'heavy', patrol: 90 },
      { x: 3060, y: 355, type: 'turret' },
      { x: 3180, y: 560, type: 'crawler', patrol: 130 }
    ],
    pickups: [
      { x: 700, y: 315, kind: 'weapon', weapon: 'flame' },
      { x: 1460, y: 415, kind: 'shield' },
      { x: 2040, y: 415, kind: 'weapon', weapon: 'spread' },
      { x: 2800, y: 415, kind: 'overdrive' },
      { x: 3520, y: 415, kind: 'weapon', weapon: 'flame' }
    ],
    boss: {
      name: 'Chimera-07 Bio-Warden',
      title: 'Mutated Cyber-Organism',
      hp: 2450,
      x: 4040,
      y: 390,
      type: 'chimera_07',
      color: '#34d399',
      phases: 3
    }
  },

  // =========================================================================
  // SECTOR 08 — ALIEN HIVE APPROACH
  // =========================================================================
  {
    id: 8,
    code: 'SECTOR 08',
    name: 'Alien Hive Approach',
    subtitle: 'Organic Spore Tunnels',
    briefing:
      'The lab walls give way to pulsating xenomorph bio-mass. Fight through swarms of crawlers and drones to slay the Hive Queen Larva.',
    objective: 'Clear the organic hive tunnels and defeat the Hive Queen Larva.',
    biome: 'hive',
    palette: {
      skyTop: '#1f0914',
      skyBottom: '#4a122c',
      bgFar: '#2e0d1d',
      bgMid: '#521533',
      ground: '#2b1320',
      groundTop: '#f472b6',
      accent: '#ec4899',
      hazard: '#a3e635'
    },
    length: 4400,
    groundY: 560,
    iceFriction: false,
    platforms: [
      { x: 360, y: 455, w: 180, h: 18, type: 'oneway' },
      { x: 610, y: 355, w: 170, h: 18, type: 'oneway' },
      { x: 850, y: 255, w: 160, h: 18, type: 'oneway' },
      { x: 1090, y: 360, w: 170, h: 18, type: 'moving', dx: 110, dy: 0, speed: 2.0 },
      { x: 1400, y: 455, w: 190, h: 18, type: 'oneway' },
      { x: 1660, y: 548, w: 130, h: 14, type: 'hazard' },
      { x: 1650, y: 445, w: 160, h: 18, type: 'oneway' },
      { x: 1890, y: 350, w: 180, h: 18, type: 'oneway' },
      { x: 2150, y: 455, w: 190, h: 18, type: 'oneway' },
      { x: 2420, y: 355, w: 170, h: 18, type: 'moving', dx: 0, dy: 85, speed: 1.9 },
      { x: 2680, y: 455, w: 190, h: 18, type: 'oneway' },
      { x: 2950, y: 355, w: 190, h: 18, type: 'oneway' },
      // Boss arena (length - 950 = 3450)
      { x: 3540, y: 455, w: 180, h: 18, type: 'oneway' },
      { x: 3800, y: 350, w: 180, h: 18, type: 'oneway' },
      { x: 4060, y: 455, w: 160, h: 18, type: 'oneway' }
    ],
    spawns: [
      { x: 450, y: 560, type: 'crawler', patrol: 160 },
      { x: 690, y: 355, type: 'crawler', patrol: 100 },
      { x: 930, y: 255, type: 'sniper' },
      { x: 1200, y: 220, type: 'drone', patrol: 160 },
      { x: 1480, y: 455, type: 'heavy', patrol: 90 },
      { x: 1800, y: 220, type: 'drone', patrol: 160 },
      { x: 1970, y: 350, type: 'turret' },
      { x: 2240, y: 560, type: 'crawler', patrol: 170 },
      { x: 2540, y: 210, type: 'jetpack', patrol: 160 },
      { x: 2770, y: 455, type: 'heavy', patrol: 90 },
      { x: 3040, y: 355, type: 'sniper' },
      { x: 3240, y: 560, type: 'crawler', patrol: 150 }
    ],
    pickups: [
      { x: 930, y: 215, kind: 'weapon', weapon: 'spread' },
      { x: 1480, y: 415, kind: 'shield' },
      { x: 2240, y: 415, kind: 'weapon', weapon: 'flame' },
      { x: 3040, y: 315, kind: 'overdrive' },
      { x: 3620, y: 415, kind: 'weapon', weapon: 'laser' }
    ],
    boss: {
      name: 'Hive Queen Larva',
      title: 'Xenomorph Broodmother',
      hp: 2700,
      x: 4140,
      y: 370,
      type: 'hive_queen',
      color: '#ec4899',
      phases: 3
    }
  },

  // =========================================================================
  // SECTOR 09 — RED FALCON CITADEL
  // =========================================================================
  {
    id: 9,
    code: 'SECTOR 09',
    name: 'Red Falcon Citadel',
    subtitle: 'Imperial Command Spire',
    briefing:
      'Only the inner citadel stands between Vanguard and the Overmind. Eliminate the elite Shadow Commander and seize the central lift.',
    objective: 'Storm the Crimson Citadel and defeat the Shadow Commander.',
    biome: 'citadel',
    palette: {
      skyTop: '#16090d',
      skyBottom: '#45121b',
      bgFar: '#260c11',
      bgMid: '#4a1520',
      ground: '#24161a',
      groundTop: '#f87171',
      accent: '#ef4444',
      hazard: '#fb923c'
    },
    length: 4500,
    groundY: 560,
    iceFriction: false,
    platforms: [
      { x: 360, y: 455, w: 180, h: 20, type: 'solid' },
      { x: 620, y: 355, w: 180, h: 18, type: 'oneway' },
      { x: 880, y: 455, w: 180, h: 18, type: 'moving', dx: 130, dy: 0, speed: 2.0 },
      { x: 1200, y: 355, w: 180, h: 18, type: 'oneway' },
      { x: 1460, y: 548, w: 130, h: 14, type: 'hazard' },
      { x: 1450, y: 445, w: 160, h: 18, type: 'oneway' },
      { x: 1690, y: 350, w: 180, h: 18, type: 'oneway' },
      { x: 1950, y: 245, w: 170, h: 18, type: 'oneway' },
      { x: 2210, y: 350, w: 180, h: 20, type: 'solid' },
      { x: 2480, y: 455, w: 190, h: 18, type: 'oneway' },
      { x: 2750, y: 355, w: 180, h: 18, type: 'moving', dx: 120, dy: 0, speed: 2.1 },
      { x: 3060, y: 455, w: 190, h: 18, type: 'oneway' },
      // Boss arena (length - 950 = 3550)
      { x: 3640, y: 455, w: 180, h: 18, type: 'oneway' },
      { x: 3900, y: 350, w: 180, h: 18, type: 'oneway' },
      { x: 4160, y: 455, w: 160, h: 18, type: 'oneway' }
    ],
    spawns: [
      { x: 450, y: 455, type: 'turret' },
      { x: 700, y: 355, type: 'sniper' },
      { x: 1000, y: 560, type: 'heavy', patrol: 100 },
      { x: 1280, y: 355, type: 'trooper', patrol: 110 },
      { x: 1580, y: 220, type: 'jetpack', patrol: 160 },
      { x: 1770, y: 350, type: 'turret' },
      { x: 2030, y: 245, type: 'sniper' },
      { x: 2290, y: 350, type: 'heavy', patrol: 90 },
      { x: 2570, y: 455, type: 'trooper', patrol: 120 },
      { x: 2860, y: 210, type: 'drone', patrol: 160 },
      { x: 3150, y: 455, type: 'heavy', patrol: 90 },
      { x: 3340, y: 560, type: 'trooper', patrol: 120 }
    ],
    pickups: [
      { x: 700, y: 315, kind: 'weapon', weapon: 'homing' },
      { x: 1530, y: 405, kind: 'shield' },
      { x: 2030, y: 205, kind: 'weapon', weapon: 'laser' },
      { x: 3150, y: 415, kind: 'overdrive' },
      { x: 3720, y: 415, kind: 'weapon', weapon: 'spread' }
    ],
    boss: {
      name: 'Shadow Commander',
      title: 'Crimson Vanguard Executioner',
      hp: 2950,
      x: 4230,
      y: 410,
      type: 'shadow_commander',
      color: '#ef4444',
      phases: 3
    }
  },

  // =========================================================================
  // SECTOR 10 — HEART OF RED FALCON
  // =========================================================================
  {
    id: 10,
    code: 'SECTOR 10',
    name: 'Heart of Red Falcon',
    subtitle: 'Final Overmind Nexus',
    briefing:
      'You have reached the alien nerve center at the heart of Galuga. Obliterate the Red Falcon Overmind and escape before the island self-destructs!',
    objective: 'Destroy the Red Falcon Overmind and save Earth.',
    biome: 'core',
    palette: {
      skyTop: '#0c0514',
      skyBottom: '#2d0b3a',
      bgFar: '#1a0726',
      bgMid: '#3b0d47',
      ground: '#1f1028',
      groundTop: '#fb7185',
      accent: '#facc15',
      hazard: '#ef4444'
    },
    length: 4650,
    groundY: 560,
    iceFriction: false,
    platforms: [
      { x: 360, y: 455, w: 180, h: 18, type: 'oneway' },
      { x: 610, y: 355, w: 170, h: 18, type: 'oneway' },
      { x: 850, y: 548, w: 130, h: 14, type: 'hazard' },
      { x: 840, y: 445, w: 160, h: 18, type: 'oneway' },
      { x: 1080, y: 350, w: 180, h: 18, type: 'moving', dx: 130, dy: 0, speed: 2.1 },
      { x: 1400, y: 455, w: 190, h: 18, type: 'oneway' },
      { x: 1660, y: 355, w: 180, h: 18, type: 'oneway' },
      { x: 1920, y: 250, w: 170, h: 18, type: 'oneway' },
      { x: 2180, y: 355, w: 180, h: 18, type: 'moving', dx: 0, dy: 90, speed: 2.0 },
      { x: 2450, y: 455, w: 190, h: 18, type: 'oneway' },
      { x: 2720, y: 548, w: 130, h: 14, type: 'hazard' },
      { x: 2710, y: 445, w: 160, h: 18, type: 'oneway' },
      { x: 2950, y: 350, w: 190, h: 18, type: 'oneway' },
      { x: 3220, y: 455, w: 200, h: 18, type: 'oneway' },
      // Boss arena (length - 950 = 3700)
      { x: 3780, y: 455, w: 180, h: 18, type: 'oneway' },
      { x: 4040, y: 350, w: 180, h: 18, type: 'oneway' },
      { x: 4300, y: 455, w: 170, h: 18, type: 'oneway' }
    ],
    spawns: [
      { x: 440, y: 560, type: 'crawler', patrol: 150 },
      { x: 690, y: 355, type: 'sniper' },
      { x: 980, y: 220, type: 'drone', patrol: 160 },
      { x: 1480, y: 455, type: 'heavy', patrol: 100 },
      { x: 1740, y: 355, type: 'turret' },
      { x: 2000, y: 250, type: 'sniper' },
      { x: 2320, y: 220, type: 'jetpack', patrol: 160 },
      { x: 2540, y: 455, type: 'heavy', patrol: 90 },
      { x: 2860, y: 210, type: 'drone', patrol: 160 },
      { x: 3040, y: 350, type: 'turret' },
      { x: 3310, y: 455, type: 'heavy', patrol: 100 },
      { x: 3480, y: 560, type: 'crawler', patrol: 140 }
    ],
    pickups: [
      { x: 690, y: 315, kind: 'weapon', weapon: 'spread' },
      { x: 1480, y: 415, kind: 'shield' },
      { x: 2000, y: 210, kind: 'weapon', weapon: 'homing' },
      { x: 2540, y: 415, kind: 'shield' },
      { x: 3310, y: 415, kind: 'overdrive' },
      { x: 3860, y: 415, kind: 'weapon', weapon: 'laser' }
    ],
    boss: {
      name: 'Red Falcon Overmind',
      title: 'Apex Alien Core',
      hp: 3400,
      x: 4380,
      y: 300,
      type: 'red_falcon_overmind',
      color: '#facc15',
      phases: 3
    }
  }
];
