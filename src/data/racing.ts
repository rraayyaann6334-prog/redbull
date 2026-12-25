export interface F1Driver {
  id: string;
  name: string;
  number: string;
  nationality: string;
  role: string;
  bio: string;
  photo: string;
  accent: string;
  stats: {
    label: string;
    value: string;
  }[];
  achievements: string[];
}

export interface F1Race {
  round: number;
  name: string;
  country: string;
  circuit: string;
  date: string;
  status: 'Scheduled' | 'TBD';
  notes: string;
}

export interface F1TechSystem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  specs: { label: string; value: string }[];
  cameraPreset: 'FRONT' | 'SIDE' | 'REAR' | 'TOP';
}

export interface F1GalleryItem {
  id: string;
  category: string;
  title: string;
  caption: string;
  gradient: string;
  accent: string;
}

export const F1_DRIVERS: F1Driver[] = [
  {
    id: 'max-verstappen',
    name: 'Max Verstappen',
    number: '01',
    nationality: 'Netherlands',
    role: 'Oracle Red Bull Racing Driver',
    bio: 'Four-time Formula 1 World Drivers’ Champion known for relentless race pace, precision wet-weather mastery, and surgical tyre management.',
    photo: '/images/racing/max-verstappen.jpg',
    accent: '#E31837',
    stats: [
      { label: 'WORLD TITLES', value: '4' },
      { label: 'SEASON ERA', value: '2015–PRESENT' },
      { label: 'RACING NO.', value: '#1' },
      { label: 'TEAM', value: 'RED BULL RACING' },
    ],
    achievements: [
      '4× Formula 1 World Drivers’ Champion (2021, 2022, 2023, 2024)',
      'Youngest Formula 1 Grand Prix winner in history',
      'Record single-season Grand Prix victories (2023)',
    ],
  },
  {
    id: 'liam-lawson',
    name: 'Liam Lawson',
    number: '30',
    nationality: 'New Zealand',
    role: 'Red Bull Racing Program Driver',
    bio: 'Aggressive, adaptable racer promoted through the Red Bull Junior Team after impressing with fearless overtakes and composure across Super Formula and F1.',
    photo: '/images/racing/liam-lawson.jpg',
    accent: '#064DFF',
    stats: [
      { label: 'PROGRAM', value: 'RED BULL JUNIOR' },
      { label: 'NATIONALITY', value: 'NEW ZEALAND' },
      { label: 'RACING NO.', value: '#30' },
      { label: 'TEAM', value: 'RED BULL FAMILY' },
    ],
    achievements: [
      'Multi-time race winner in FIA Formula 2 & DTM',
      'Runner-up in 2023 Super Formula Championship',
      'Points scorer in debut F1 substitute campaign',
    ],
  },
];

export const F1_CALENDAR: F1Race[] = [
  { round: 1, name: 'Australian Grand Prix', country: 'Australia', circuit: 'Albert Park Circuit', date: 'March', status: 'Scheduled', notes: 'Season opener' },
  { round: 2, name: 'Chinese Grand Prix', country: 'China', circuit: 'Shanghai International Circuit', date: 'March', status: 'Scheduled', notes: 'Sprint venue' },
  { round: 3, name: 'Japanese Grand Prix', country: 'Japan', circuit: 'Suzuka Circuit', date: 'April', status: 'Scheduled', notes: 'Classic figure-eight' },
  { round: 4, name: 'Bahrain Grand Prix', country: 'Bahrain', circuit: 'Bahrain International Circuit', date: 'April', status: 'Scheduled', notes: 'Night race' },
  { round: 5, name: 'Saudi Arabian Grand Prix', country: 'Saudi Arabia', circuit: 'Jeddah Corniche Circuit', date: 'April', status: 'Scheduled', notes: 'High-speed street circuit' },
  { round: 6, name: 'Miami Grand Prix', country: 'United States', circuit: 'Miami International Autodrome', date: 'May', status: 'Scheduled', notes: 'Sprint venue' },
  { round: 7, name: 'Monaco Grand Prix', country: 'Monaco', circuit: 'Circuit de Monaco', date: 'May', status: 'Scheduled', notes: 'Crown jewel street race' },
  { round: 8, name: 'Austrian Grand Prix', country: 'Austria', circuit: 'Red Bull Ring', date: 'June', status: 'Scheduled', notes: 'Red Bull home race' },
  { round: 9, name: 'British Grand Prix', country: 'United Kingdom', circuit: 'Silverstone Circuit', date: 'July', status: 'Scheduled', notes: 'Home of F1' },
  { round: 10, name: 'Singapore Grand Prix', country: 'Singapore', circuit: 'Marina Bay Street Circuit', date: 'October', status: 'Scheduled', notes: 'Iconic night race' },
  { round: 11, name: 'São Paulo Grand Prix', country: 'Brazil', circuit: 'Autódromo José Carlos Pace', date: 'November', status: 'Scheduled', notes: 'Sprint venue' },
  { round: 12, name: 'Abu Dhabi Grand Prix', country: 'UAE', circuit: 'Yas Marina Circuit', date: 'December', status: 'Scheduled', notes: 'Twilight season finale' },
];

export const F1_TECH_SYSTEMS: F1TechSystem[] = [
  {
    id: 'aero',
    title: 'Aerodynamics',
    subtitle: 'Ground-Effect Downforce Architecture',
    description: 'Sculpted Venturi underfloor tunnels channel high-velocity air beneath the chassis, generating extreme suction downforce while keeping straight-line drag minimal.',
    specs: [
      { label: 'CONCEPT', value: 'Ground-Effect Tunnels' },
      { label: 'BALANCE', value: 'Low-Drag High-Efficiency' },
      { label: 'BODYWORK', value: 'Carbon Composite' },
    ],
    cameraPreset: 'SIDE',
  },
  {
    id: 'front-wing',
    title: 'Front Wing',
    subtitle: 'Primary Airflow Conditioner',
    description: 'Multi-element carbon wing directing clean airflow around the front tyres, into the sidepod inlets, and down into the underfloor tunnels.',
    specs: [
      { label: 'ELEMENTS', value: 'Multi-Plane Flap Array' },
      { label: 'MATERIAL', value: 'Autoclaved Carbon Fibre' },
      { label: 'FUNCTION', value: 'Front Downforce & Outwash' },
    ],
    cameraPreset: 'FRONT',
  },
  {
    id: 'rear-wing',
    title: 'Rear Wing',
    subtitle: 'Rear Stability & DRS System',
    description: 'High-efficiency beam and upper wing assembly balancing cornering traction with a Drag Reduction System (DRS) flap for overtaking speed.',
    specs: [
      { label: 'ACTUATION', value: 'Hydraulic DRS Flap' },
      { label: 'MOUNTING', value: 'Central Swan-Neck Pylon' },
      { label: 'PURPOSE', value: 'Traction & Straight Speed' },
    ],
    cameraPreset: 'REAR',
  },
  {
    id: 'tyres',
    title: 'Tyres',
    subtitle: '18-Inch Low-Profile Slicks',
    description: 'Wide low-profile racing slicks engineered for rapid thermal windows, peak lateral grip, and sharp turn-in response under heavy braking.',
    specs: [
      { label: 'WHEEL SIZE', value: '18-Inch Forged Alloy' },
      { label: 'COMPOUNDS', value: 'Soft · Medium · Hard' },
      { label: 'WET OPTIONS', value: 'Intermediate · Full Wet' },
    ],
    cameraPreset: 'SIDE',
  },
  {
    id: 'power-unit',
    title: 'Hybrid Power Unit',
    subtitle: '1.6L V6 Turbo Hybrid',
    description: 'Ultra-efficient turbocharged internal combustion engine paired with dual energy recovery systems (MGU-K and MGU-H) harvesting kinetic and exhaust energy.',
    specs: [
      { label: 'CONFIGURATION', value: '1.6L V6 Turbo Hybrid' },
      { label: 'ENERGY RECOVERY', value: 'ERS (MGU-K / MGU-H)' },
      { label: 'TRANSMISSION', value: '8-Speed Seamless Sequential' },
    ],
    cameraPreset: 'TOP',
  },
  {
    id: 'braking',
    title: 'Braking System',
    subtitle: 'Carbon-Carbon Deceleration',
    description: 'Ventilated carbon discs and brake-by-wire rear modulation capable of decelerating from over 300 km/h with extreme thermal resilience.',
    specs: [
      { label: 'DISCS', value: 'Carbon-Carbon Composite' },
      { label: 'REAR CONTROL', value: 'Electronic Brake-by-Wire' },
      { label: 'PEAK LOAD', value: '5+ G Deceleration' },
    ],
    cameraPreset: 'FRONT',
  },
  {
    id: 'steering',
    title: 'Steering Wheel',
    subtitle: 'Cockpit Telemetry Hub',
    description: 'Carbon-fibre command centre putting differential maps, brake bias, ERS deployment, radio, and pit limiter controls at the driver’s fingertips.',
    specs: [
      { label: 'DISPLAY', value: 'Full-Colour Telemetry LCD' },
      { label: 'PADDLES', value: 'Shift · Clutch · DRS' },
      { label: 'CONSTRUCTION', value: 'Custom Moulded Carbon' },
    ],
    cameraPreset: 'TOP',
  },
];

export const F1_GALLERY: F1GalleryItem[] = [
  {
    id: 'racing-action',
    category: 'TRACK ACTION',
    title: 'High-Speed Apex',
    caption: 'Precision ground-effect balance through sweeping high-G corners.',
    gradient: 'linear-gradient(135deg, #02081c 0%, #072264 48%, #E31837 100%)',
    accent: '#E31837',
  },
  {
    id: 'pit-stop',
    category: 'PIT CREW',
    title: 'Sub-Two-Second Precision',
    caption: 'Synchronised choreography from wheel-gun lock to green-light release.',
    gradient: 'linear-gradient(135deg, #070b14 0%, #0a1b42 55%, #FACC15 100%)',
    accent: '#FACC15',
  },
  {
    id: 'starting-grid',
    category: 'STARTING GRID',
    title: 'Lights Out Readiness',
    caption: 'Tension on the grid as tyre blankets clear and engines hold peak revs.',
    gradient: 'linear-gradient(135deg, #050509 0%, #101933 50%, #064DFF 100%)',
    accent: '#064DFF',
  },
  {
    id: 'night-race',
    category: 'NIGHT RACE',
    title: 'Floodlit Reflections',
    caption: 'Matte navy bodywork slicing through illuminated street circuits after dark.',
    gradient: 'linear-gradient(135deg, #01040f 0%, #06143b 45%, #3B82F6 100%)',
    accent: '#60A5FA',
  },
  {
    id: 'podium',
    category: 'PODIUM',
    title: 'Championship Standard',
    caption: 'Celebrating relentless engineering and fearless racecraft on the top step.',
    gradient: 'linear-gradient(135deg, #09060c 0%, #300a19 52%, #E31837 100%)',
    accent: '#E31837',
  },
  {
    id: 'garage',
    category: 'TEAM GARAGE',
    title: 'Factory Calibration',
    caption: 'Telemetry screens, front-wing adjustments, and carbon-fibre preparation.',
    gradient: 'linear-gradient(135deg, #04070f 0%, #0e1726 55%, #64748B 100%)',
    accent: '#E8DFC9',
  },
];
