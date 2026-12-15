import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Globe,
  Ship,
  Plane,
  Truck,
  AlertTriangle,
  ShieldCheck,
  Navigation,
  Sliders,
  Calculator,
  Thermometer,
  Package,
  Activity,
  Check,
  X,
  Play,
  Pause,
  Sparkles,
  Eye,
  Sun,
  Moon,
  ArrowRight,
  ChevronRight,
  RefreshCw,
  MapPin,
  Clock,
  DollarSign,
  Layers,
  BarChart3,
  HelpCircle,
  Anchor,
} from 'lucide-react';

// ============================================================================
// 1. GLOBAL MAP HUBS, CONTINENTAL POLYGONS & DISRUPTION SCENARIO DEFINITIONS
// ============================================================================
// Normalized [0..1000 x 0..500] equirectangular-style radar coordinate system
const CONTINENT_POLYGONS = [
  // North America
  [
    [70, 82],
    [135, 68],
    [225, 72],
    [282, 108],
    [275, 152],
    [232, 188],
    [198, 224],
    [172, 222],
    [146, 184],
    [116, 152],
    [82, 118],
  ],
  // Greenland
  [
    [296, 48],
    [352, 42],
    [366, 76],
    [322, 92],
  ],
  // South America
  [
    [234, 248],
    [286, 256],
    [326, 298],
    [312, 366],
    [276, 434],
    [254, 432],
    [244, 355],
    [224, 294],
  ],
  // Europe
  [
    [438, 86],
    [496, 72],
    [556, 82],
    [568, 128],
    [526, 152],
    [474, 156],
    [442, 134],
  ],
  // Africa
  [
    [446, 174],
    [518, 172],
    [566, 214],
    [572, 286],
    [534, 368],
    [498, 372],
    [476, 298],
    [436, 242],
  ],
  // Asia & Middle East
  [
    [566, 82],
    [688, 72],
    [815, 84],
    [886, 116],
    [864, 176],
    [806, 218],
    [742, 246],
    [684, 248],
    [642, 214],
    [588, 206],
    [564, 154],
  ],
  // Southeast Asia & Maritime Archipelago
  [
    [762, 254],
    [814, 258],
    [836, 284],
    [774, 288],
  ],
  // Australia & Oceania
  [
    [784, 326],
    [864, 322],
    [884, 372],
    [842, 404],
    [786, 384],
  ],
];

const GLOBAL_HUBS = {
  losAngeles: { name: 'Los Angeles', x: 146, y: 168, region: 'US West Coast' },
  newYork: { name: 'New York', x: 258, y: 154, region: 'US East Coast' },
  santos: { name: 'Santos', x: 314, y: 348, region: 'South America' },
  rotterdam: { name: 'Rotterdam', x: 472, y: 124, region: 'NW Europe' },
  antwerp: { name: 'Antwerp', x: 466, y: 131, region: 'NW Europe' },
  hamburg: { name: 'Hamburg', x: 488, y: 118, region: 'Northern Europe' },
  dubai: { name: 'Dubai Jebel Ali', x: 604, y: 204, region: 'Middle East' },
  mumbai: { name: 'Mumbai JNPT', x: 656, y: 222, region: 'South Asia' },
  singapore: { name: 'Singapore', x: 758, y: 266, region: 'ASEAN Hub' },
  shenzhen: { name: 'Shenzhen', x: 794, y: 204, region: 'Pearl River Delta' },
  shanghai: { name: 'Shanghai', x: 814, y: 178, region: 'East China' },
  tokyo: { name: 'Tokyo', x: 868, y: 162, region: 'North Asia' },
};

const DISRUPTION_SCENARIOS = [
  {
    id: 'red-sea',
    title: 'Red Sea / Suez Corridor Closure',
    shortTitle: 'Red Sea / Suez Closure',
    severity: 'CRITICAL',
    hazardX: 558,
    hazardY: 212,
    hazardRadius: 34,
    affectedShipmentIds: ['SHP-4109', 'SHP-5504'],
    delayHours: '+168 hrs (+7.0d Cape Diversion)',
    summary:
      'Maritime security exclusion zone across Bab-el-Mandeb & Suez Canal transit lanes impacting Asia–Europe & Gulf feeders.',
    rerouteActionLabel: 'Apply AI Sea-Air Re-Route',
    rerouteDescription:
      'AI Control Tower bridges Mumbai JNPT → Dubai Air Cargo → Rotterdam Express, bypassing Red Sea blockade and saving 5.8 transit days.',
  },
  {
    id: 'typhoon-scs',
    title: 'South China Sea Typhoon',
    shortTitle: 'South China Sea Typhoon',
    severity: 'HIGH',
    hazardX: 812,
    hazardY: 218,
    hazardRadius: 38,
    affectedShipmentIds: ['SHP-8841', 'SHP-9920', 'SHP-5504'],
    delayHours: '+96 hrs (+4.0d Storm Hold)',
    summary:
      'Category-4 Super Typhoon tracking across Luzon Strait & East China Sea lane, halting vessel departures from Shanghai & Shenzhen.',
    rerouteActionLabel: 'Apply AI Sea-Air Re-Route',
    rerouteDescription:
      'AI Control Tower shifts Trans-Pacific & North Asia corridors onto high-altitude northern jet-stream & Busan transshipment arcs.',
  },
  {
    id: 'rotterdam-strike',
    title: 'Rotterdam Port Strike',
    shortTitle: 'Rotterdam Port Strike',
    severity: 'HIGH',
    hazardX: 472,
    hazardY: 124,
    hazardRadius: 28,
    affectedShipmentIds: ['SHP-4109', 'SHP-6315', 'SHP-7288'],
    delayHours: '+114 hrs (+4.8d Berth Queue)',
    summary:
      'Automated container terminal labor stoppage at Maasvlakte II creating a 34-vessel anchorage backlog across North Sea gateways.',
    rerouteActionLabel: 'Apply AI Sea-Air Re-Route',
    rerouteDescription:
      'AI Control Tower diverts incoming vessels to Antwerp & Zeebrugge automated berths with dedicated high-speed European rail shuttles.',
  },
];

// 6 Active Global Shipments moving continuously along curved corridors
const INITIAL_SHIPMENTS = [
  {
    id: 'SHP-8841',
    containerId: 'AFRU-8841209',
    corridor: 'Shanghai → Los Angeles',
    originKey: 'shanghai',
    destKey: 'losAngeles',
    mode: 'Ocean FCL',
    vesselOrFlight: 'MV Pacific Horizon (18,000 TEU)',
    cargoSku: 'Semiconductors (3nm Wafer Lots)',
    cargoValue: '$4.20M',
    weightKg: 14800,
    customsStatus: 'Pre-Cleared (ACE Automated)',
    etaBaseline: 'Dec 22 • 14:30 PST',
    etaRerouted: 'Dec 21 • 09:15 PST (Air-Bridge)',
    progressOffset: 0.22,
    speed: 0.022,
    normalCtrl: { x: 480, y: 74 },
    rerouteCtrl: { x: 480, y: 36 },
    milestones: [
      { step: 'Origin Gate-In • Yangshan Terminal', status: 'done', time: 'Dec 10' },
      { step: 'Export Customs & X-Ray Cleared', status: 'done', time: 'Dec 11' },
      { step: 'Trans-Pacific Mainline Transit', status: 'active', time: 'Live' },
      { step: 'Port of LA Automated Pier 300', status: 'pending', time: 'Dec 22' },
    ],
  },
  {
    id: 'SHP-4109',
    containerId: 'AFRU-4109884',
    corridor: 'Mumbai JNPT → Rotterdam',
    originKey: 'mumbai',
    destKey: 'rotterdam',
    mode: 'Ocean FCL',
    vesselOrFlight: 'MV Arabian Star (14,500 TEU)',
    cargoSku: 'Pharma Biologics (Cold-Chain)',
    cargoValue: '$3.65M',
    weightKg: 11200,
    customsStatus: 'In Transit • EU ICS2 Filed',
    etaBaseline: 'Dec 26 • 08:00 CET',
    etaRerouted: 'Dec 19 • 16:40 CET (Dubai Air-Bridge)',
    progressOffset: 0.56,
    speed: 0.019,
    normalCtrl: { x: 542, y: 226 },
    rerouteCtrl: { x: 585, y: 112 },
    milestones: [
      { step: 'Mumbai JNPT Reefer Plug-In', status: 'done', time: 'Dec 08' },
      { step: 'Indian Customs EDI Release', status: 'done', time: 'Dec 09' },
      { step: 'Arabian Sea / Europe Corridor', status: 'active', time: 'Live' },
      { step: 'Rotterdam / Antwerp Cold Hub', status: 'pending', time: 'Dec 26' },
    ],
  },
  {
    id: 'SHP-9920',
    containerId: 'AFAX-9920410',
    corridor: 'Singapore → Tokyo',
    originKey: 'singapore',
    destKey: 'tokyo',
    mode: 'Air Express',
    vesselOrFlight: 'Flight AFX-702 (B777F Freighter)',
    cargoSku: 'EV Battery Cells (Solid-State)',
    cargoValue: '$2.85M',
    weightKg: 6400,
    customsStatus: 'Cleared (NACCS Digital)',
    etaBaseline: 'Dec 16 • 19:45 JST',
    etaRerouted: 'Dec 16 • 21:10 JST (Jet-Stream Arc)',
    progressOffset: 0.41,
    speed: 0.036,
    normalCtrl: { x: 822, y: 222 },
    rerouteCtrl: { x: 774, y: 158 },
    milestones: [
      { step: 'Changi Airfreight Centre ULD Build', status: 'done', time: 'Dec 15' },
      { step: 'Dangerous Goods UN3480 Verified', status: 'done', time: 'Dec 15' },
      { step: 'Airborne FL370 Northbound', status: 'active', time: 'Live' },
      { step: 'Narita Cargo Terminal Express', status: 'pending', time: 'Dec 16' },
    ],
  },
  {
    id: 'SHP-6315',
    containerId: 'AFRU-6315772',
    corridor: 'Hamburg → New York',
    originKey: 'hamburg',
    destKey: 'newYork',
    mode: 'Ocean FCL',
    vesselOrFlight: 'MV Atlantic Sovereign (16,200 TEU)',
    cargoSku: 'Precision Industrial Robotics',
    cargoValue: '$3.10M',
    weightKg: 19500,
    customsStatus: 'Pre-Cleared (CBP ISF-10)',
    etaBaseline: 'Dec 21 • 11:20 EST',
    etaRerouted: 'Dec 21 • 14:00 EST (Antwerp Shuttle)',
    progressOffset: 0.64,
    speed: 0.024,
    normalCtrl: { x: 374, y: 102 },
    rerouteCtrl: { x: 370, y: 156 },
    milestones: [
      { step: 'Hamburg Altenwerder Gate-In', status: 'done', time: 'Dec 11' },
      { step: 'EU Export Manifest Verified', status: 'done', time: 'Dec 12' },
      { step: 'North Atlantic Great Circle', status: 'active', time: 'Live' },
      { step: 'Port Newark Container Terminal', status: 'pending', time: 'Dec 21' },
    ],
  },
  {
    id: 'SHP-5504',
    containerId: 'AFRL-5504118',
    corridor: 'Shenzhen → Dubai',
    originKey: 'shenzhen',
    destKey: 'dubai',
    mode: 'Rail Intermodal',
    vesselOrFlight: 'Eurasia Express Block Train #19',
    cargoSku: 'Luxury Textiles & Smart Apparel',
    cargoValue: '$1.92M',
    weightKg: 12900,
    customsStatus: 'Border Verified (TIR Carnet)',
    etaBaseline: 'Dec 20 • 17:00 GST',
    etaRerouted: 'Dec 19 • 11:30 GST (Northern Rail)',
    progressOffset: 0.35,
    speed: 0.025,
    normalCtrl: { x: 702, y: 238 },
    rerouteCtrl: { x: 695, y: 146 },
    milestones: [
      { step: 'Yantian Intermodal Rail Ramp', status: 'done', time: 'Dec 10' },
      { step: 'Alashankou Corridor Seal Check', status: 'done', time: 'Dec 13' },
      { step: 'Central Asia → Gulf Transit', status: 'active', time: 'Live' },
      { step: 'Jebel Ali Free Zone Bonded Hub', status: 'pending', time: 'Dec 20' },
    ],
  },
  {
    id: 'SHP-7288',
    containerId: 'AFRU-7288603',
    corridor: 'Santos → Antwerp',
    originKey: 'santos',
    destKey: 'antwerp',
    mode: 'Ocean FCL',
    vesselOrFlight: 'MV Southern Cross (12,400 TEU)',
    cargoSku: 'Specialty Agri-Bio Extracts',
    cargoValue: '$2.70M',
    weightKg: 21400,
    customsStatus: 'In Transit • Phytosanitary OK',
    etaBaseline: 'Dec 24 • 06:45 CET',
    etaRerouted: 'Dec 24 • 08:15 CET (Zeebrugge Direct)',
    progressOffset: 0.48,
    speed: 0.021,
    normalCtrl: { x: 368, y: 232 },
    rerouteCtrl: { x: 342, y: 205 },
    milestones: [
      { step: 'Santos Brasil Terminal Loading', status: 'done', time: 'Dec 09' },
      { step: 'SISCOMEX Export Clearance', status: 'done', time: 'Dec 10' },
      { step: 'South-North Atlantic Corridor', status: 'active', time: 'Live' },
      { step: 'Port of Antwerp-Bruges Pier 1700', status: 'pending', time: 'Dec 24' },
    ],
  },
];

// ============================================================================
// 2. MODULE 2: COLD-CHAIN & IOT CONTAINER SENSOR TELEMETRY PROFILES
// ============================================================================
const IOT_CONTAINERS = [
  {
    id: 'AF-9042',
    label: 'Container #AF-9042 Pharma Reefer',
    cargo: 'mRNA Biologics & Monoclonal Antibodies',
    route: 'Mumbai JNPT → Rotterdam',
    setpointRange: '2.0°C to 8.0°C',
    nominalTemp: 4.2,
    minSafe: 2.0,
    maxSafe: 8.0,
    nominalHumidity: 48,
    nominalShockG: 0.12,
    sealHash: 'ARMED • AES-256 #9F42C',
    tempSeries: [4.3, 4.2, 4.1, 4.4, 4.2, 4.0, 4.1, 4.3, 4.2, 4.1, 4.2, 4.2],
    humiditySeries: [49, 48, 48, 50, 49, 47, 48, 49, 48, 47, 48, 48],
    shockSeries: [0.11, 0.14, 0.12, 0.19, 0.13, 0.10, 0.12, 0.15, 0.11, 0.12, 0.13, 0.12],
  },
  {
    id: 'AF-3318',
    label: 'Container #AF-3318 Li-Ion Cells',
    cargo: 'High-Density EV Prismatic Battery Modules',
    route: 'Singapore → Tokyo',
    setpointRange: '15.0°C to 25.0°C',
    nominalTemp: 19.4,
    minSafe: 15.0,
    maxSafe: 25.0,
    nominalHumidity: 36,
    nominalShockG: 0.18,
    sealHash: 'ARMED • AES-256 #3318E',
    tempSeries: [19.8, 19.6, 19.5, 19.3, 19.4, 19.2, 19.5, 19.7, 19.4, 19.3, 19.4, 19.4],
    humiditySeries: [38, 37, 36, 36, 35, 36, 37, 36, 36, 35, 36, 36],
    shockSeries: [0.16, 0.22, 0.18, 0.24, 0.17, 0.15, 0.19, 0.21, 0.17, 0.18, 0.16, 0.18],
  },
  {
    id: 'AF-7721',
    label: 'Container #AF-7721 Apparel FCL',
    cargo: 'Haute Couture Cashmere & Technical Outerwear',
    route: 'Shenzhen → Dubai',
    setpointRange: '10.0°C to 24.0°C',
    nominalTemp: 17.8,
    minSafe: 10.0,
    maxSafe: 24.0,
    nominalHumidity: 44,
    nominalShockG: 0.15,
    sealHash: 'ARMED • AES-256 #7721A',
    tempSeries: [18.1, 18.0, 17.9, 17.7, 17.8, 17.6, 17.8, 18.0, 17.9, 17.7, 17.8, 17.8],
    humiditySeries: [45, 45, 44, 43, 44, 44, 45, 44, 43, 44, 44, 44],
    shockSeries: [0.14, 0.15, 0.13, 0.17, 0.15, 0.14, 0.16, 0.15, 0.14, 0.15, 0.14, 0.15],
  },
];

const IOT_TIMESTAMPS = [
  '00:00',
  '02:00',
  '04:00',
  '06:00',
  '08:00',
  '10:00',
  '12:00',
  '14:00',
  '16:00',
  '18:00',
  '20:00',
  '22:00',
];

// ============================================================================
// 3. MODULE 3: LANDED COST & CUSTOMS DUTY CORRIDOR & HS CODE PRESETS
// ============================================================================
const TRADE_CORRIDORS = [
  {
    id: 'sha-lax',
    label: 'Shanghai → Los Angeles',
    distanceNm: 5710,
    oceanRatePerKg: 0.42,
    hybridRatePerKg: 1.65,
    airRatePerKg: 4.15,
    oceanDays: 14,
    hybridDays: 7,
    airDays: 2,
    insurancePct: 0.0045,
  },
  {
    id: 'bom-rtm',
    label: 'Mumbai JNPT → Rotterdam',
    distanceNm: 6340,
    oceanRatePerKg: 0.48,
    hybridRatePerKg: 1.78,
    airRatePerKg: 4.40,
    oceanDays: 18,
    hybridDays: 8,
    airDays: 2,
    insurancePct: 0.0052,
  },
  {
    id: 'sin-tyo',
    label: 'Singapore → Tokyo',
    distanceNm: 2890,
    oceanRatePerKg: 0.31,
    hybridRatePerKg: 1.24,
    airRatePerKg: 2.95,
    oceanDays: 7,
    hybridDays: 4,
    airDays: 1,
    insurancePct: 0.0038,
  },
  {
    id: 'ham-nyc',
    label: 'Hamburg → New York',
    distanceNm: 3520,
    oceanRatePerKg: 0.38,
    hybridRatePerKg: 1.48,
    airRatePerKg: 3.60,
    oceanDays: 10,
    hybridDays: 5,
    airDays: 2,
    insurancePct: 0.0041,
  },
];

const PRODUCT_HS_CATEGORIES = [
  { id: 'semiconductors', label: 'Semiconductors & Microelectronics (HS 8542)', defaultDuty: 0 },
  { id: 'pharma', label: 'Pharma Biologics & MedTech (HS 3002)', defaultDuty: 2.5 },
  { id: 'ev-cells', label: 'EV Lithium-Ion Battery Modules (HS 8507)', defaultDuty: 5.5 },
  { id: 'robotics', label: 'Industrial Robotics & CNC Systems (HS 8479)', defaultDuty: 8.0 },
  { id: 'apparel', label: 'Luxury Textiles & Technical Apparel (HS 6201)', defaultDuty: 14.5 },
];

// ============================================================================
// 4. MODULE 4: GLOBAL PORT CONGESTION & CARRIER SLA SCORECARDS
// ============================================================================
const GLOBAL_PORTS = [
  {
    id: 'shanghai',
    name: 'Shanghai (Yangshan)',
    country: 'China',
    vesselQueue: 14,
    avgDwellDays: 1.9,
    craneMph: 38.4,
    utilizationPct: 81,
    status: 'Fluid',
  },
  {
    id: 'singapore',
    name: 'Singapore (Tuas Mega)',
    country: 'Singapore',
    vesselQueue: 11,
    avgDwellDays: 1.4,
    craneMph: 41.2,
    utilizationPct: 76,
    status: 'Optimal',
  },
  {
    id: 'rotterdam',
    name: 'Rotterdam (Maasvlakte)',
    country: 'Netherlands',
    vesselQueue: 23,
    avgDwellDays: 3.6,
    craneMph: 31.8,
    utilizationPct: 92,
    status: 'Elevated',
  },
  {
    id: 'losAngeles',
    name: 'Los Angeles (Pier 300)',
    country: 'United States',
    vesselQueue: 9,
    avgDwellDays: 2.1,
    craneMph: 35.6,
    utilizationPct: 79,
    status: 'Fluid',
  },
  {
    id: 'mumbai',
    name: 'Mumbai JNPT (Nhava Sheva)',
    country: 'India',
    vesselQueue: 12,
    avgDwellDays: 2.3,
    craneMph: 33.9,
    utilizationPct: 83,
    status: 'Fluid',
  },
  {
    id: 'dubai',
    name: 'Dubai Jebel Ali (DPW)',
    country: 'UAE',
    vesselQueue: 7,
    avgDwellDays: 1.2,
    craneMph: 42.5,
    utilizationPct: 71,
    status: 'Optimal',
  },
];

const CARRIER_SCORECARDS = [
  {
    rank: 1,
    carrier: 'AeroFreight AirBridge Cargo',
    mode: 'Air Express',
    onTimePct: 99.1,
    scheduleReliability: 'A+',
    avgVariance: '-0.2d',
    activeLoads: 34,
  },
  {
    rank: 2,
    carrier: 'Maersk Gemini Ocean Alliance',
    mode: 'Ocean FCL',
    onTimePct: 96.8,
    scheduleReliability: 'A',
    avgVariance: '+0.3d',
    activeLoads: 48,
  },
  {
    rank: 3,
    carrier: 'Eurasia Silk-Rail Intermodal',
    mode: 'Rail Intermodal',
    onTimePct: 95.4,
    scheduleReliability: 'A',
    avgVariance: '+0.4d',
    activeLoads: 22,
  },
  {
    rank: 4,
    carrier: 'CMA CGM Med-Express Line',
    mode: 'Ocean FCL',
    onTimePct: 93.7,
    scheduleReliability: 'B+',
    avgVariance: '+0.8d',
    activeLoads: 27,
  },
  {
    rank: 5,
    carrier: 'Cathay Cargo Trans-Pacific',
    mode: 'Air Express',
    onTimePct: 98.4,
    scheduleReliability: 'A+',
    avgVariance: '-0.1d',
    activeLoads: 17,
  },
];

// ============================================================================
// 5. HIGH-DPI 60FPS GLOBAL TRADE ROUTE & DISRUPTION RADAR CANVAS
// ============================================================================
function evalQuadraticBezier(p0, p1, p2, t) {
  const inv = 1 - t;
  return {
    x: inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x,
    y: inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y,
  };
}

function GlobalTradeRadarCanvas({
  shipments,
  selectedShipmentId,
  onSelectShipment,
  activeDisruption,
  isRerouted,
  isPaused,
  isDark,
}) {
  const canvasRef = useRef(null);
  const hitTargetsRef = useRef([]);
  const propsRef = useRef({
    shipments,
    selectedShipmentId,
    activeDisruption,
    isRerouted,
    isPaused,
    isDark,
  });

  useEffect(() => {
    propsRef.current = {
      shipments,
      selectedShipmentId,
      activeDisruption,
      isRerouted,
      isPaused,
      isDark,
    };
  }, [
    shipments,
    selectedShipmentId,
    activeDisruption,
    isRerouted,
    isPaused,
    isDark,
  ]);

  useEffect(() => {
    let animId;
    let lastTime = performance.now();
    let elapsed = 0;

    const drawLoop = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const {
        shipments: list,
        selectedShipmentId: selId,
        activeDisruption: disruption,
        isRerouted: rerouted,
        isPaused: paused,
        isDark: dark,
      } = propsRef.current;

      if (!paused) {
        elapsed += dt;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
          const targetW = Math.round(rect.width * dpr);
          const targetH = Math.round(rect.height * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }

          const ctx = canvas.getContext('2d');
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const w = rect.width;
          const h = rect.height;

          const sx = (nx) => (nx / 1000) * w;
          const sy = (ny) => (ny / 500) * h;

          // 1. Maritime Radar Background Fill
          ctx.fillStyle = dark ? '#050810' : '#EBF3FA';
          ctx.fillRect(0, 0, w, h);

          // 2. Latitude / Longitude Graticule Grid
          ctx.strokeStyle = dark
            ? 'rgba(56, 189, 248, 0.065)'
            : 'rgba(2, 132, 199, 0.11)';
          ctx.lineWidth = 1;
          for (let gx = 100; gx < 1000; gx += 100) {
            ctx.beginPath();
            ctx.moveTo(sx(gx), 0);
            ctx.lineTo(sx(gx), h);
            ctx.stroke();
          }
          for (let gy = 80; gy < 500; gy += 80) {
            ctx.beginPath();
            ctx.moveTo(0, sy(gy));
            ctx.lineTo(w, sy(gy));
            ctx.stroke();
          }

          // Equator & Prime Meridian Highlight Lines
          ctx.save();
          ctx.strokeStyle = dark
            ? 'rgba(56, 189, 248, 0.14)'
            : 'rgba(2, 132, 199, 0.22)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(0, sy(255));
          ctx.lineTo(w, sy(255));
          ctx.stroke();
          ctx.restore();

          // 3. Stylized Continental Landmasses
          CONTINENT_POLYGONS.forEach((poly) => {
            ctx.save();
            ctx.beginPath();
            poly.forEach(([px, py], idx) => {
              if (idx === 0) ctx.moveTo(sx(px), sy(py));
              else ctx.lineTo(sx(px), sy(py));
            });
            ctx.closePath();
            ctx.fillStyle = dark ? '#0F1829' : '#CBD5E1';
            ctx.fill();
            ctx.strokeStyle = dark
              ? 'rgba(56, 189, 248, 0.22)'
              : 'rgba(71, 85, 105, 0.35)';
            ctx.lineWidth = 1.15;
            ctx.stroke();
            ctx.restore();
          });

          // 4. Animated Hazard Zone Overlay (when a Disruption is active)
          if (disruption) {
            const hx = sx(disruption.hazardX);
            const hy = sy(disruption.hazardY);
            const baseR = (disruption.hazardRadius / 1000) * w;
            const pulseR = baseR * (1 + 0.18 * Math.sin(elapsed * 4.2));

            ctx.save();
            const radGrad = ctx.createRadialGradient(
              hx,
              hy,
              baseR * 0.15,
              hx,
              hy,
              pulseR * 1.45
            );
            if (rerouted) {
              radGrad.addColorStop(0, 'rgba(245, 158, 11, 0.22)');
              radGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
            } else {
              radGrad.addColorStop(0, 'rgba(244, 63, 94, 0.42)');
              radGrad.addColorStop(0.6, 'rgba(245, 158, 11, 0.22)');
              radGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
            }
            ctx.fillStyle = radGrad;
            ctx.beginPath();
            ctx.arc(hx, hy, pulseR * 1.45, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = rerouted ? '#F59E0B' : '#F43F5E';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.arc(hx, hy, pulseR, 0, Math.PI * 2);
            ctx.stroke();

            // Hazard Zone Callout Label
            ctx.fillStyle = rerouted ? '#FBBF24' : '#FB7185';
            ctx.font = '700 10px monospace';
            ctx.fillText(
              `${rerouted ? 'BYPASSED:' : 'HAZARD:'} ${disruption.shortTitle.toUpperCase()}`,
              Math.min(w - 190, Math.max(12, hx - 68)),
              Math.max(24, hy - pulseR - 6)
            );
            ctx.restore();
          }

          // 5. Shipping Corridors & Live Moving Shipments
          const nextHits = [];
          list.forEach((shp) => {
            const orig = GLOBAL_HUBS[shp.originKey];
            const dest = GLOBAL_HUBS[shp.destKey];
            if (!orig || !dest) return;

            const isAffected =
              disruption && disruption.affectedShipmentIds.includes(shp.id);
            const ctrlNorm =
              isAffected && rerouted ? shp.rerouteCtrl : shp.normalCtrl;

            const p0 = { x: sx(orig.x), y: sy(orig.y) };
            const p1 = { x: sx(ctrlNorm.x), y: sy(ctrlNorm.y) };
            const p2 = { x: sx(dest.x), y: sy(dest.y) };

            const isSelected = shp.id === selId;

            // If affected and rerouted, draw ghost dashed original obstructed path
            if (isAffected && rerouted) {
              const oldCtrl = {
                x: sx(shp.normalCtrl.x),
                y: sy(shp.normalCtrl.y),
              };
              ctx.save();
              ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
              ctx.lineWidth = 1.2;
              ctx.setLineDash([3, 5]);
              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.quadraticCurveTo(oldCtrl.x, oldCtrl.y, p2.x, p2.y);
              ctx.stroke();
              ctx.restore();
            }

            // Active Corridor Arc Color
            let arcColor = '#38BDF8';
            if (isAffected && !rerouted) {
              arcColor = '#F43F5E';
            } else if (isAffected && rerouted) {
              arcColor = '#10B981';
            } else if (shp.mode === 'Air Express') {
              arcColor = '#38BDF8';
            } else if (shp.mode === 'Rail Intermodal') {
              arcColor = '#F59E0B';
            }

            ctx.save();
            ctx.strokeStyle = arcColor;
            ctx.globalAlpha = isSelected ? 0.95 : 0.52;
            ctx.lineWidth = isSelected ? 2.6 : 1.6;
            if (shp.mode === 'Air Express' || (isAffected && rerouted)) {
              ctx.setLineDash([6, 4]);
            }
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
            ctx.stroke();
            ctx.restore();

            // Compute animated position along Bezier corridor
            const t = (shp.progressOffset + elapsed * shp.speed) % 1;
            const pos = evalQuadraticBezier(p0, p1, p2, t);
            nextHits.push({ id: shp.id, x: pos.x, y: pos.y });

            // Glowing Marker Halo
            ctx.save();
            ctx.fillStyle = `${arcColor}33`;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, isSelected ? 13 : 9, 0, Math.PI * 2);
            ctx.fill();

            // Core Shipment Beacon
            ctx.fillStyle = arcColor;
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = isSelected ? 2.2 : 1.5;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, isSelected ? 5.6 : 4.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Compact Shipment ID Tag
            ctx.fillStyle = dark ? '#F8FAFC' : '#0F172A';
            ctx.font = isSelected ? '700 10px monospace' : '600 9px monospace';
            ctx.fillText(shp.id, pos.x + 8, pos.y + 3);
            ctx.restore();
          });

          hitTargetsRef.current = nextHits;

          // 6. Major Global Hub Port Nodes
          Object.values(GLOBAL_HUBS).forEach((hub) => {
            const hx = sx(hub.x);
            const hy = sy(hub.y);
            ctx.save();
            ctx.fillStyle = dark ? '#38BDF8' : '#0284C7';
            ctx.beginPath();
            ctx.arc(hx, hy, 2.6, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = dark ? '#94A3B8' : '#475569';
            ctx.font = '600 9px sans-serif';
            ctx.fillText(hub.name, hx + 5, hy - 4);
            ctx.restore();
          });

          // 7. Top-Left Live Radar Telemetry Overlay
          ctx.fillStyle = dark ? '#94A3B8' : '#334155';
          ctx.font = '600 10px monospace';
          ctx.fillText(
            `GLOBAL AIS / ADS-B / EDI TELEMETRY • ${
              paused ? 'PAUSED' : 'LIVE TRACKING'
            } • CLICK ANY VESSEL TO INSPECT`,
            12,
            18
          );
        }
      }

      animId = requestAnimationFrame(drawLoop);
    };

    animId = requestAnimationFrame(drawLoop);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    let closestId = null;
    let closestDist = 26;
    hitTargetsRef.current.forEach((item) => {
      const dist = Math.hypot(item.x - clickX, item.y - clickY);
      if (dist < closestDist) {
        closestDist = dist;
        closestId = item.id;
      }
    });

    if (closestId) {
      onSelectShipment(closestId);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleCanvasClick}
      className="w-full h-[270px] sm:h-[330px] rounded-xl block cursor-pointer"
    />
  );
}

// ============================================================================
// 6. MAIN APPLICATION — AEROFREIGHT OS GLOBAL SUPPLY CHAIN CONTROL TOWER
// ============================================================================
export default function App() {
  // Persistent Theme ('dark' Maritime Radar Obsidian Dark | 'light' Daylight Operations Mode)
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('aerofreight_theme_v1') === 'light'
        ? 'light'
        : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('aerofreight_theme_v1', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Active Navigation Tab ('map' | 'iot' | 'landed-cost' | 'ports')
  const [activeTab, setActiveTab] = useState('map');

  // Persistent Disruption & AI Re-Route State
  const [disruptionState, setDisruptionState] = useState(() => {
    try {
      const saved = localStorage.getItem('aerofreight_disruption_v1');
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore parse errors
    }
    return {
      scenarioId: null, // null | 'red-sea' | 'typhoon-scs' | 'rotterdam-strike'
      isRerouted: false,
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        'aerofreight_disruption_v1',
        JSON.stringify(disruptionState)
      );
    } catch {
      // Ignore storage errors
    }
  }, [disruptionState]);

  // Persistent Selected Shipment ID
  const [selectedShipmentId, setSelectedShipmentId] = useState(() => {
    try {
      return localStorage.getItem('aerofreight_shipment_v1') || 'SHP-4109';
    } catch {
      return 'SHP-4109';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('aerofreight_shipment_v1', selectedShipmentId);
    } catch {
      // Ignore storage errors
    }
  }, [selectedShipmentId]);

  const [isRadarPaused, setIsRadarPaused] = useState(false);

  // Module 2: Cold-Chain & IoT Container Telemetry State
  const [selectedContainerId, setSelectedContainerId] = useState('AF-9042');
  const [excursionAlertActive, setExcursionAlertActive] = useState(false);
  const [hoveredIotIdx, setHoveredIotIdx] = useState(6);

  // Module 3: Persistent Landed Cost & Customs Duty Calculator Inputs
  const [calcInputs, setCalcInputs] = useState(() => {
    try {
      const saved = localStorage.getItem('aerofreight_calc_v1');
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore parse errors
    }
    return {
      cargoValue: 125000,
      weightKg: 4200,
      unitCount: 500,
      corridorId: 'sha-lax',
      freightMode: 'hybrid', // 'ocean' | 'hybrid' | 'air'
      categoryId: 'ev-cells',
      dutyRatePct: 5.5,
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem('aerofreight_calc_v1', JSON.stringify(calcInputs));
    } catch {
      // Ignore storage errors
    }
  }, [calcInputs]);

  // Module 4: Port & Carrier Mode Filter
  const [carrierModeFilter, setCarrierModeFilter] = useState('ALL');
  const [selectedPortId, setSelectedPortId] = useState('rotterdam');

  // Modals & Toast Feedback
  const [opsBriefOpen, setOpsBriefOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  const showToast = useCallback((text) => {
    setToastMsg(text);
    setTimeout(() => {
      setToastMsg((curr) => (curr === text ? null : curr));
    }, 3200);
  }, []);

  // ==========================================================================
  // 7. COMPUTED EXECUTIVE KPIs, DISRUPTION METRICS, IOT & LANDED COST
  // ==========================================================================
  const activeDisruption = useMemo(
    () =>
      DISRUPTION_SCENARIOS.find((d) => d.id === disruptionState.scenarioId) ||
      null,
    [disruptionState.scenarioId]
  );

  const selectedShipment = useMemo(
    () =>
      INITIAL_SHIPMENTS.find((s) => s.id === selectedShipmentId) ||
      INITIAL_SHIPMENTS[0],
    [selectedShipmentId]
  );

  const executiveKpis = useMemo(() => {
    if (!activeDisruption) {
      return {
        cargoValue: '$18.42M',
        slaBadge: '96.4% On-Time SLA',
        leadTime: '14.2 Days',
        leadDelta: '-1.8d optimized',
        atRiskCount: 1,
        atRiskLabel: '1 Minor',
        atRiskStatus: 'normal',
        emissions: '412.6 tCO2e',
        emissionsDelta: '-11.4% Sea-Air blend',
      };
    }

    if (!disruptionState.isRerouted) {
      return {
        cargoValue: '$18.42M',
        slaBadge: '84.2% SLA Impacted',
        leadTime: '18.9 Days',
        leadDelta: '+4.7d hazard delay',
        atRiskCount: 4,
        atRiskLabel: '4 Critical',
        atRiskStatus: 'critical',
        emissions: '449.2 tCO2e',
        emissionsDelta: '+8.9% idle queue fuel',
      };
    }

    // AI Sea-Air Re-Route applied!
    return {
      cargoValue: '$18.42M',
      slaBadge: '99.2% On-Time SLA',
      leadTime: '12.6 Days',
      leadDelta: '-3.4d AI Re-Routed',
      atRiskCount: 0,
      atRiskLabel: '0 Delayed',
      atRiskStatus: 'resolved',
      emissions: '398.4 tCO2e',
      emissionsDelta: '-14.2% AI Sea-Air optimal',
    };
  }, [activeDisruption, disruptionState.isRerouted]);

  // IoT Active Container Series (with simulated thermal excursion spike if toggled)
  const activeIotContainer = useMemo(() => {
    const base =
      IOT_CONTAINERS.find((c) => c.id === selectedContainerId) ||
      IOT_CONTAINERS[0];

    if (!excursionAlertActive) {
      return {
        ...base,
        liveTemp: base.nominalTemp,
        statusLabel: 'NOMINAL • WITHIN SETPOINT',
        isAlert: false,
      };
    }

    // Inject realistic thermal excursion at index 7-8 followed by automated reefer compressor recovery
    const spikedTemp = base.tempSeries.map((val, idx) => {
      if (idx === 7) return Number((base.maxSafe + 2.4).toFixed(1));
      if (idx === 8) return Number((base.maxSafe + 3.1).toFixed(1));
      if (idx === 9) return Number((base.maxSafe + 0.6).toFixed(1));
      return val;
    });

    return {
      ...base,
      tempSeries: spikedTemp,
      liveTemp: Number((base.maxSafe + 3.1).toFixed(1)),
      statusLabel: 'EXCURSION ALERT • COMPRESSOR BOOST ENGAGED',
      isAlert: true,
    };
  }, [selectedContainerId, excursionAlertActive]);

  // Landed Cost & Mode Comparison Computation
  const landedCostSummary = useMemo(() => {
    const corridor =
      TRADE_CORRIDORS.find((c) => c.id === calcInputs.corridorId) ||
      TRADE_CORRIDORS[0];

    const computeForMode = (modeKey) => {
      const rate =
        modeKey === 'ocean'
          ? corridor.oceanRatePerKg
          : modeKey === 'hybrid'
          ? corridor.hybridRatePerKg
          : corridor.airRatePerKg;
      const days =
        modeKey === 'ocean'
          ? corridor.oceanDays
          : modeKey === 'hybrid'
          ? corridor.hybridDays
          : corridor.airDays;

      const baseFreight = Math.round(calcInputs.weightKg * rate + 420);
      const insurance = Math.round(
        calcInputs.cargoValue * corridor.insurancePct
      );
      const customsDuty = Math.round(
        (calcInputs.cargoValue + baseFreight) * (calcInputs.dutyRatePct / 100)
      );
      const totalLanded =
        calcInputs.cargoValue + baseFreight + insurance + customsDuty;
      const perUnit = totalLanded / Math.max(1, calcInputs.unitCount);
      const co2Tons =
        modeKey === 'ocean'
          ? ((calcInputs.weightKg / 1000) * 0.14).toFixed(2)
          : modeKey === 'hybrid'
          ? ((calcInputs.weightKg / 1000) * 0.62).toFixed(2)
          : ((calcInputs.weightKg / 1000) * 2.15).toFixed(2);

      return {
        modeKey,
        days,
        baseFreight,
        insurance,
        customsDuty,
        totalLanded,
        perUnit,
        co2Tons,
      };
    };

    const ocean = computeForMode('ocean');
    const hybrid = computeForMode('hybrid');
    const air = computeForMode('air');
    const active =
      calcInputs.freightMode === 'ocean'
        ? ocean
        : calcInputs.freightMode === 'air'
        ? air
        : hybrid;

    return { corridor, ocean, hybrid, air, active };
  }, [calcInputs]);

  // Trigger or Cycle Disruption from Top Header Button
  const handleHeaderDisruptionToggle = () => {
    setActiveTab('map');
    if (!disruptionState.scenarioId) {
      setDisruptionState({ scenarioId: 'red-sea', isRerouted: false });
      setSelectedShipmentId('SHP-4109');
      showToast('ALERT: Red Sea / Suez Corridor Closure triggered!');
    } else if (!disruptionState.isRerouted) {
      setDisruptionState((prev) => ({ ...prev, isRerouted: true }));
      showToast('AI Sea-Air Re-Route applied — 0 Delayed Shipments!');
    } else {
      setDisruptionState({ scenarioId: null, isRerouted: false });
      showToast('Cleared active disruption — Global corridors nominal.');
    }
  };

  // Copy or Download AI Ops Brief
  const buildOpsBriefText = () => {
    return [
      'AEROFREIGHT OS — GLOBAL SUPPLY CHAIN CONTROL TOWER BRIEF',
      'Network Status: 148 Active Containers • Live AIS/ADS-B/EDI Sync',
      '---------------------------------------------------------------',
      `1. Active Cargo Value in Transit: ${executiveKpis.cargoValue} (${executiveKpis.slaBadge})`,
      `2. Avg Transit Lead Time: ${executiveKpis.leadTime} (${executiveKpis.leadDelta})`,
      `3. At-Risk / Delayed Shipments: ${executiveKpis.atRiskLabel}`,
      `4. Scope 3 Freight Emissions: ${executiveKpis.emissions} (${executiveKpis.emissionsDelta})`,
      '',
      `ACTIVE DISRUPTION STATUS: ${
        activeDisruption
          ? `${activeDisruption.title} — ${
              disruptionState.isRerouted
                ? 'MITIGATED VIA AI SEA-AIR RE-ROUTE'
                : 'UNMITIGATED HAZARD'
            }`
          : 'All 6 Global Trade Corridors Operating Normally'
      }`,
    ].join('\n');
  };

  const handleCopyOpsBrief = () => {
    const text = buildOpsBriefText();
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('Copied AI Ops Brief to clipboard!');
    } catch {
      showToast('Ops Brief ready in modal.');
    }
  };

  const handleDownloadOpsBrief = () => {
    const text = buildOpsBriefText();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'AeroFreight-OS-Control-Tower-Brief.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Downloaded AeroFreight-OS-Control-Tower-Brief.txt');
  };

  // ==========================================================================
  // 8. THEME TOKENS (MARITIME RADAR OBSIDIAN DARK VS. DAYLIGHT OPERATIONS)
  // ==========================================================================
  const isDark = theme === 'dark';

  const ui = isDark
    ? {
        page: 'bg-[#060911] text-[#F1F5F9]',
        header: 'bg-[#090E1B]/95 border-[#1C2840] backdrop-blur-md',
        card: 'bg-[#0C1220] border-[#1C2840] shadow-[0_14px_36px_rgba(0,0,0,0.45)]',
        subCard: 'bg-[#11192C] border-[#243352]',
        muted: 'text-[#94A3B8]',
        cyanText: 'text-[#38BDF8]',
        emeraldText: 'text-[#10B981]',
        amberText: 'text-[#F59E0B]',
        roseText: 'text-[#F43F5E]',
        activeTab:
          'bg-[#38BDF8]/15 border-[#38BDF8]/70 text-[#7DD3FC] shadow-[0_0_15px_rgba(56,189,248,0.16)]',
        hover: 'hover:bg-[#16223A]',
      }
    : {
        page: 'bg-[#F8FAFC] text-[#0F172A]',
        header: 'bg-white/95 border-[#CBD5E1] backdrop-blur-md',
        card: 'bg-white border-[#CBD5E1] shadow-[0_10px_28px_rgba(15,23,42,0.06)]',
        subCard: 'bg-[#F1F5F9] border-[#CBD5E1]',
        muted: 'text-[#475569]',
        cyanText: 'text-[#0284C7]',
        emeraldText: 'text-[#059669]',
        amberText: 'text-[#D97706]',
        roseText: 'text-[#E11D48]',
        activeTab: 'bg-[#38BDF8]/15 border-[#0284C7] text-[#0369A1]',
        hover: 'hover:bg-[#E2E8F0]/75',
      };

  const NAV_TABS = [
    { id: 'map', label: '01. Live Trade Map & Re-Routing', icon: Globe },
    { id: 'iot', label: '02. Cold-Chain & IoT Sensors', icon: Thermometer },
    { id: 'landed-cost', label: '03. Landed Cost & Tariff Calc', icon: Calculator },
    { id: 'ports', label: '04. Ports & Carrier SLAs', icon: Anchor },
  ];

  const isSelectedShipmentAffected =
    activeDisruption &&
    activeDisruption.affectedShipmentIds.includes(selectedShipment.id);

  // ==========================================================================
  // 9. RENDER AEROFREIGHT OS CONTROL TOWER
  // ==========================================================================
  return (
    <div className={`min-h-dvh w-full flex flex-col ${ui.page}`}>
      {/* TOP COMMAND HEADER */}
      <header className={`sticky top-0 z-30 border-b ${ui.header}`}>
        <div className="max-w-[1480px] mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          {/* Brand Mark + Network Status Badge */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#38BDF8] via-[#10B981] to-[#F59E0B] flex items-center justify-center text-slate-950 shadow-md shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold tracking-tight text-sm sm:text-base">
                  AeroFreight OS
                </span>
                <span
                  className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${ui.subCard} ${ui.cyanText}`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                  <span>Global Control Tower • 148 Active Containers</span>
                </span>
              </div>
              <p className={`text-[10px] font-mono sm:hidden ${ui.cyanText}`}>
                Control Tower • 148 Containers
              </p>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleHeaderDisruptionToggle}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                activeDisruption && !disruptionState.isRerouted
                  ? 'bg-[#F43F5E] text-white border-[#FDA4AF] shadow-sm'
                  : activeDisruption && disruptionState.isRerouted
                  ? 'bg-[#10B981] text-slate-950 border-[#6EE7B7] shadow-sm'
                  : `${ui.subCard} ${ui.amberText} ${ui.hover}`
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>
                {!activeDisruption
                  ? 'Simulate Disruption'
                  : !disruptionState.isRerouted
                  ? 'Apply AI Re-Route'
                  : 'Disruption Mitigated'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label="Toggle Daylight Operations Mode or Radar Dark Mode"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${ui.subCard} ${ui.hover}`}
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden md:inline">Daylight Ops</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="hidden md:inline">Radar Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setOpsBriefOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#38BDF8] to-[#10B981] text-slate-950 shadow-xs hover:opacity-95 transition-opacity"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Ops Brief</span>
            </button>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              aria-label="Control Tower Guide"
              className={`p-1.5 rounded-xl border transition-colors ${ui.subCard} ${ui.hover}`}
            >
              <HelpCircle className={`w-4 h-4 ${ui.cyanText}`} />
            </button>
          </div>
        </div>

        {/* 4 Clean Studio Navigation Tabs */}
        <div
          className={`border-t px-3 sm:px-6 py-1.5 ${
            isDark
              ? 'border-[#152036] bg-[#070B15]'
              : 'border-[#E2E8F0] bg-[#F1F5F9]'
          }`}
        >
          <div className="max-w-[1480px] mx-auto flex items-center gap-2 overflow-x-auto">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? ui.activeTab
                      : `${ui.card} ${ui.muted} ${ui.hover}`
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* FLOATING TOAST NOTIFICATION */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl border border-[#38BDF8]/50 bg-[#0C1220]/95 text-[#F1F5F9] shadow-2xl backdrop-blur-md flex items-center gap-2 text-xs">
          <Check className="w-4 h-4 text-[#10B981] shrink-0" />
          <span className="font-medium">{toastMsg}</span>
        </div>
      )}

      {/* ======================================================================
          MAIN WORKSPACE CONTAINER
         ====================================================================== */}
      <main className="flex-1 max-w-[1480px] w-full mx-auto px-3 sm:px-6 py-4 space-y-4">
        {/* TOP 4 EXECUTIVE SUPPLY CHAIN KPI CARDS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {/* KPI 1: Active Cargo Value in Transit */}
          <div className={`rounded-2xl border p-3.5 sm:p-4 space-y-1.5 ${ui.card}`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-semibold ${ui.muted}`}>
                Active Cargo Value in Transit
              </span>
              <DollarSign className={`w-4 h-4 ${ui.cyanText}`} />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xl sm:text-2xl font-mono font-extrabold">
                {executiveKpis.cargoValue}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  disruptionState.scenarioId && !disruptionState.isRerouted
                    ? 'bg-[#F59E0B]/15 text-[#F59E0B]'
                    : 'bg-[#10B981]/15 text-[#10B981]'
                }`}
              >
                {executiveKpis.slaBadge}
              </span>
            </div>
          </div>

          {/* KPI 2: Avg Transit Lead Time */}
          <div className={`rounded-2xl border p-3.5 sm:p-4 space-y-1.5 ${ui.card}`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-semibold ${ui.muted}`}>
                Avg Transit Lead Time
              </span>
              <Clock className={`w-4 h-4 ${ui.emeraldText}`} />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xl sm:text-2xl font-mono font-extrabold">
                {executiveKpis.leadTime}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  disruptionState.scenarioId && !disruptionState.isRerouted
                    ? 'bg-[#F43F5E]/15 text-[#F43F5E]'
                    : 'bg-[#38BDF8]/15 text-[#38BDF8]'
                }`}
              >
                {executiveKpis.leadDelta}
              </span>
            </div>
          </div>

          {/* KPI 3: At-Risk / Delayed Shipments */}
          <div
            className={`rounded-2xl border p-3.5 sm:p-4 space-y-1.5 transition-colors ${
              executiveKpis.atRiskStatus === 'critical'
                ? 'border-[#F43F5E]/70 bg-[#F43F5E]/10'
                : ui.card
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-semibold ${ui.muted}`}>
                At-Risk / Delayed Shipments
              </span>
              <AlertTriangle
                className={`w-4 h-4 ${
                  executiveKpis.atRiskStatus === 'critical'
                    ? ui.roseText
                    : executiveKpis.atRiskStatus === 'resolved'
                    ? ui.emeraldText
                    : ui.amberText
                }`}
              />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span
                className={`text-xl sm:text-2xl font-mono font-extrabold ${
                  executiveKpis.atRiskStatus === 'critical'
                    ? ui.roseText
                    : executiveKpis.atRiskStatus === 'resolved'
                    ? ui.emeraldText
                    : ''
                }`}
              >
                {executiveKpis.atRiskLabel}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  executiveKpis.atRiskStatus === 'critical'
                    ? 'bg-[#F43F5E]/20 text-[#F43F5E]'
                    : executiveKpis.atRiskStatus === 'resolved'
                    ? 'bg-[#10B981]/20 text-[#10B981]'
                    : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                }`}
              >
                {executiveKpis.atRiskStatus === 'critical'
                  ? 'Action Required'
                  : executiveKpis.atRiskStatus === 'resolved'
                  ? 'AI Re-Routed'
                  : '99.3% Clean'}
              </span>
            </div>
          </div>

          {/* KPI 4: Scope 3 Freight Emissions */}
          <div className={`rounded-2xl border p-3.5 sm:p-4 space-y-1.5 ${ui.card}`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-semibold ${ui.muted}`}>
                Scope 3 Freight Emissions
              </span>
              <ShieldCheck className={`w-4 h-4 ${ui.emeraldText}`} />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xl sm:text-2xl font-mono font-extrabold">
                {executiveKpis.emissions}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981]">
                {executiveKpis.emissionsDelta}
              </span>
            </div>
          </div>
        </section>

        {/* ====================================================================
            MODULE 1 — INTERACTIVE GLOBAL TRADE ROUTE MAP & AI DISRUPTION SIMULATOR
           ==================================================================== */}
        {activeTab === 'map' && (
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Left 8 Columns: Global Radar Canvas, Disruption Simulator & Manifest Strip */}
            <div
              className={`xl:col-span-8 rounded-2xl border p-4 space-y-3.5 ${ui.card}`}
            >
              {/* Disruption Trigger Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm sm:text-base font-bold">
                    Live Global Trade Corridors &amp; Autonomous Disruption
                    Re-Routing
                  </h2>
                  <p className={`text-xs ${ui.muted}`}>
                    Trigger geopolitical/weather disruptions below or click any
                    moving vessel/aircraft to inspect customs telemetry
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsRadarPaused((p) => !p)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold ${ui.subCard} ${ui.hover}`}
                  >
                    {isRadarPaused ? (
                      <>
                        <Play className="w-3.5 h-3.5 text-[#10B981]" />
                        <span>Resume Radar</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    )}
                  </button>

                  {disruptionState.scenarioId && (
                    <button
                      type="button"
                      onClick={() => {
                        setDisruptionState({
                          scenarioId: null,
                          isRerouted: false,
                        });
                        showToast('Reset all trade lanes to baseline.');
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold ${ui.subCard} ${ui.hover}`}
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Clear Hazard</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 3 One-Click Disruption Scenario Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {DISRUPTION_SCENARIOS.map((sc) => {
                  const isActive = disruptionState.scenarioId === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        setDisruptionState({
                          scenarioId: sc.id,
                          isRerouted: false,
                        });
                        setSelectedShipmentId(sc.affectedShipmentIds[0]);
                        showToast(`Triggered Hazard: ${sc.title}`);
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                        isActive
                          ? 'border-[#F43F5E] bg-[#F43F5E]/15 text-[#F43F5E]'
                          : `${ui.subCard} ${ui.hover}`
                      }`}
                    >
                      <div>
                        <span className="text-xs font-bold block">
                          {sc.title}
                        </span>
                        <span className={`text-[10px] font-mono ${ui.muted}`}>
                          {sc.delayHours}
                        </span>
                      </div>
                      <AlertTriangle
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#F43F5E]' : 'text-[#F59E0B]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Active Disruption Banner + One-Click AI Sea-Air Re-Route CTA */}
              {activeDisruption && (
                <div
                  className={`p-3.5 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                    disruptionState.isRerouted
                      ? 'border-[#10B981]/50 bg-[#10B981]/10'
                      : 'border-[#F43F5E]/60 bg-[#F43F5E]/10'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                          disruptionState.isRerouted
                            ? 'bg-[#10B981] text-slate-950'
                            : 'bg-[#F43F5E] text-white'
                        }`}
                      >
                        {disruptionState.isRerouted
                          ? 'AI SEA-AIR RE-ROUTE ACTIVE'
                          : `${activeDisruption.severity} DISRUPTION ALERT`}
                      </span>
                      <span className="text-xs font-bold">
                        {activeDisruption.title}
                      </span>
                    </div>
                    <p className={`text-xs leading-relaxed ${ui.muted}`}>
                      {disruptionState.isRerouted
                        ? activeDisruption.rerouteDescription
                        : activeDisruption.summary}
                    </p>
                  </div>

                  {!disruptionState.isRerouted ? (
                    <button
                      type="button"
                      onClick={() => {
                        setDisruptionState((prev) => ({
                          ...prev,
                          isRerouted: true,
                        }));
                        showToast(
                          'Applied AI Sea-Air Re-Route — SLA restored to 99.2%!'
                        );
                      }}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#10B981] to-[#38BDF8] text-slate-950 shadow-md hover:opacity-95"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>{activeDisruption.rerouteActionLabel}</span>
                    </button>
                  ) : (
                    <span className="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-[#10B981]">
                      <Check className="w-4 h-4" />
                      <span>SLA Restored</span>
                    </span>
                  )}
                </div>
              )}

              {/* High-DPI 60fps Global Trade Route Canvas */}
              <GlobalTradeRadarCanvas
                shipments={INITIAL_SHIPMENTS}
                selectedShipmentId={selectedShipmentId}
                onSelectShipment={setSelectedShipmentId}
                activeDisruption={activeDisruption}
                isRerouted={disruptionState.isRerouted}
                isPaused={isRadarPaused}
                isDark={isDark}
              />

              {/* Compact 6-Shipment Live Manifest Selector Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {INITIAL_SHIPMENTS.map((shp) => {
                  const selected = shp.id === selectedShipmentId;
                  const affected =
                    activeDisruption &&
                    activeDisruption.affectedShipmentIds.includes(shp.id);
                  return (
                    <button
                      key={shp.id}
                      type="button"
                      onClick={() => setSelectedShipmentId(shp.id)}
                      className={`p-2 rounded-xl border text-left transition-all ${
                        selected
                          ? isDark
                            ? 'bg-[#14223B] border-[#38BDF8]'
                            : 'bg-[#E0F2FE] border-[#0284C7]'
                          : `${ui.subCard} ${ui.hover}`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-mono font-extrabold">
                          {shp.id}
                        </span>
                        <span
                          className={`w-2 h-2 rounded-full ${
                            affected && !disruptionState.isRerouted
                              ? 'bg-[#F43F5E] animate-ping'
                              : affected && disruptionState.isRerouted
                              ? 'bg-[#10B981]'
                              : 'bg-[#38BDF8]'
                          }`}
                        />
                      </div>
                      <p className={`text-[10px] truncate mt-0.5 ${ui.muted}`}>
                        {shp.corridor}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right 4 Columns: Shipment & Customs Telemetry Inspection Drawer */}
            <div className="xl:col-span-4 space-y-4">
              <div className={`rounded-2xl border p-4 space-y-3.5 ${ui.card}`}>
                <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-700/30">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-mono font-extrabold ${ui.cyanText}`}
                      >
                        {selectedShipment.id}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          isSelectedShipmentAffected &&
                          !disruptionState.isRerouted
                            ? 'bg-[#F43F5E]/20 text-[#F43F5E]'
                            : isSelectedShipmentAffected &&
                              disruptionState.isRerouted
                            ? 'bg-[#10B981]/20 text-[#10B981]'
                            : 'bg-[#38BDF8]/15 text-[#38BDF8]'
                        }`}
                      >
                        {isSelectedShipmentAffected &&
                        !disruptionState.isRerouted
                          ? 'HAZARD DELAYED'
                          : isSelectedShipmentAffected &&
                            disruptionState.isRerouted
                          ? 'AI RE-ROUTED'
                          : selectedShipment.mode}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold mt-1">
                      {selectedShipment.corridor}
                    </h3>
                  </div>

                  {selectedShipment.mode === 'Air Express' ? (
                    <Plane className={`w-5 h-5 ${ui.cyanText}`} />
                  ) : selectedShipment.mode === 'Rail Intermodal' ? (
                    <Truck className={`w-5 h-5 ${ui.amberText}`} />
                  ) : (
                    <Ship className={`w-5 h-5 ${ui.cyanText}`} />
                  )}
                </div>

                {/* Shipment Telemetry Key-Value Grid */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className={`p-2.5 rounded-xl border ${ui.subCard}`}>
                    <span className={`block text-[10px] ${ui.muted}`}>
                      Container / ULD ID
                    </span>
                    <strong className="font-mono">
                      {selectedShipment.containerId}
                    </strong>
                  </div>
                  <div className={`p-2.5 rounded-xl border ${ui.subCard}`}>
                    <span className={`block text-[10px] ${ui.muted}`}>
                      Insured Value
                    </span>
                    <strong className={`font-mono ${ui.emeraldText}`}>
                      {selectedShipment.cargoValue}
                    </strong>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl border col-span-2 ${ui.subCard}`}
                  >
                    <span className={`block text-[10px] ${ui.muted}`}>
                      Cargo SKU &amp; Manifest
                    </span>
                    <strong>{selectedShipment.cargoSku}</strong>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl border col-span-2 ${ui.subCard}`}
                  >
                    <span className={`block text-[10px] ${ui.muted}`}>
                      Vessel / Flight Asset
                    </span>
                    <strong>{selectedShipment.vesselOrFlight}</strong>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl border col-span-2 ${ui.subCard}`}
                  >
                    <span className={`block text-[10px] ${ui.muted}`}>
                      Customs Clearance Status
                    </span>
                    <strong className={ui.emeraldText}>
                      {selectedShipment.customsStatus}
                    </strong>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl border col-span-2 ${ui.subCard}`}
                  >
                    <span className={`block text-[10px] ${ui.muted}`}>
                      Estimated Arrival (ETA)
                    </span>
                    <strong
                      className={`font-mono ${
                        isSelectedShipmentAffected &&
                        !disruptionState.isRerouted
                          ? ui.roseText
                          : isSelectedShipmentAffected &&
                            disruptionState.isRerouted
                          ? ui.emeraldText
                          : ''
                      }`}
                    >
                      {isSelectedShipmentAffected && disruptionState.isRerouted
                        ? selectedShipment.etaRerouted
                        : isSelectedShipmentAffected
                        ? `${selectedShipment.etaBaseline} (Delayed)`
                        : selectedShipment.etaBaseline}
                    </strong>
                  </div>
                </div>

                {/* Milestone Timeline */}
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-bold">
                    Live Milestone &amp; Customs Timeline
                  </p>
                  <div className="space-y-2">
                    {selectedShipment.milestones.map((m, idx) => (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${ui.subCard}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              m.status === 'done'
                                ? 'bg-[#10B981]'
                                : m.status === 'active'
                                ? 'bg-[#38BDF8] animate-pulse'
                                : 'bg-slate-600'
                            }`}
                          />
                          <span className="truncate font-medium">{m.step}</span>
                        </div>
                        <span
                          className={`text-[10px] font-mono shrink-0 ${
                            m.status === 'active' ? ui.cyanText : ui.muted
                          }`}
                        >
                          {m.time}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ====================================================================
            MODULE 2 — CONTAINER & COLD-CHAIN IOT SENSOR TELEMETRY
           ==================================================================== */}
        {activeTab === 'iot' && (
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Left 8 Columns: Live Multi-Metric Cold-Chain SVG Charts */}
            <div
              className={`xl:col-span-8 rounded-2xl border p-4 space-y-4 ${ui.card}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Thermometer className={`w-4 h-4 ${ui.cyanText}`} />
                    <h2 className="text-sm sm:text-base font-bold">
                      Container &amp; Cold-Chain IoT Telemetry (-20°C to +25°C)
                    </h2>
                  </div>
                  <p className={`text-xs mt-0.5 ${ui.muted}`}>
                    Satellite-linked reefer thermal probe, relative humidity,
                    tri-axial G-force shock &amp; cryptographic seal telemetry
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setExcursionAlertActive((prev) => {
                      const next = !prev;
                      showToast(
                        next
                          ? 'Simulated Thermal Excursion Alert (+3.1°C above ceiling) — Auto-Compressor Engaged!'
                          : 'Cleared Thermal Excursion — Reefer back at nominal setpoint.'
                      );
                      return next;
                    });
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                    excursionAlertActive
                      ? 'bg-[#F43F5E] text-white border-[#FDA4AF]'
                      : `${ui.subCard} ${ui.amberText} ${ui.hover}`
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>
                    {excursionAlertActive
                      ? 'Clear Temp Excursion Alert'
                      : 'Test Temp Excursion Alert'}
                  </span>
                </button>
              </div>

              {/* 3 Container Selector Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {IOT_CONTAINERS.map((cont) => {
                  const selected = cont.id === selectedContainerId;
                  return (
                    <button
                      key={cont.id}
                      type="button"
                      onClick={() => setSelectedContainerId(cont.id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        selected
                          ? isDark
                            ? 'bg-[#14223B] border-[#38BDF8]'
                            : 'bg-[#E0F2FE] border-[#0284C7]'
                          : `${ui.subCard} ${ui.hover}`
                      }`}
                    >
                      <span className="text-xs font-bold block">
                        {cont.label}
                      </span>
                      <span className={`text-[11px] block mt-0.5 ${ui.muted}`}>
                        {cont.route}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-bold mt-1 inline-block ${ui.emeraldText}`}
                      >
                        Setpoint: {cont.setpointRange}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Responsive SVG Temperature & Humidity Telemetry Chart */}
              <div
                className={`rounded-xl border p-3 ${
                  isDark
                    ? 'bg-[#070B14] border-[#1C2840]'
                    : 'bg-[#F8FAFC] border-[#CBD5E1]'
                }`}
              >
                <svg
                  viewBox="0 0 820 240"
                  className="w-full h-[210px] sm:h-[240px] overflow-visible select-none"
                >
                  {(() => {
                    const minTemp = -20;
                    const maxTemp = 25;
                    const mapY = (t) =>
                      205 - ((t - minTemp) / (maxTemp - minTemp)) * 185;
                    const mapX = (idx) => 56 + (idx / 11) * 740;

                    const ySafeMax = mapY(activeIotContainer.maxSafe);
                    const ySafeMin = mapY(activeIotContainer.minSafe);

                    const tempLine = activeIotContainer.tempSeries
                      .map(
                        (val, idx) =>
                          `${mapX(idx).toFixed(1)},${mapY(val).toFixed(1)}`
                      )
                      .join(' ');

                    return (
                      <>
                        {/* Safe Reefer Setpoint Band */}
                        <rect
                          x="56"
                          y={ySafeMax}
                          width="740"
                          height={Math.max(8, ySafeMin - ySafeMax)}
                          fill="#10B981"
                          opacity={isDark ? '0.13' : '0.16'}
                          rx="4"
                        />
                        <text
                          x="792"
                          y={ySafeMax - 5}
                          textAnchor="end"
                          fill="#10B981"
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="monospace"
                        >
                          Safe Ceiling ({activeIotContainer.maxSafe}°C)
                        </text>

                        {/* Horizontal Temperature Grid Lines (-20°C to +25°C) */}
                        {[-20, -10, 0, 10, 20, 25].map((deg) => {
                          const ly = mapY(deg);
                          return (
                            <g key={deg}>
                              <line
                                x1="56"
                                y1={ly}
                                x2="796"
                                y2={ly}
                                stroke={isDark ? '#1E293B' : '#CBD5E1'}
                                strokeDasharray="3 3"
                              />
                              <text
                                x="48"
                                y={ly + 4}
                                textAnchor="end"
                                fill={isDark ? '#94A3B8' : '#475569'}
                                fontSize="10"
                                fontFamily="monospace"
                              >
                                {deg}°C
                              </text>
                            </g>
                          );
                        })}

                        {/* Temperature Probe Curve */}
                        <polyline
                          fill="none"
                          stroke={
                            activeIotContainer.isAlert ? '#F43F5E' : '#38BDF8'
                          }
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={tempLine}
                        />

                        {/* Data Points & Timestamps */}
                        {activeIotContainer.tempSeries.map((val, idx) => {
                          const px = mapX(idx);
                          const py = mapY(val);
                          const outOfSpec =
                            val > activeIotContainer.maxSafe ||
                            val < activeIotContainer.minSafe;
                          const isHover = hoveredIotIdx === idx;
                          return (
                            <g
                              key={idx}
                              onMouseEnter={() => setHoveredIotIdx(idx)}
                              onClick={() => setHoveredIotIdx(idx)}
                              className="cursor-pointer"
                            >
                              <circle
                                cx={px}
                                cy={py}
                                r={isHover ? 6.5 : 4}
                                fill={
                                  outOfSpec
                                    ? '#F43F5E'
                                    : isHover
                                    ? '#10B981'
                                    : '#38BDF8'
                                }
                                stroke="#FFFFFF"
                                strokeWidth="1.8"
                              />
                              <text
                                x={px}
                                y="228"
                                textAnchor="middle"
                                fill={isDark ? '#94A3B8' : '#475569'}
                                fontSize="10"
                                fontFamily="monospace"
                              >
                                {IOT_TIMESTAMPS[idx]}
                              </text>
                            </g>
                          );
                        })}
                      </>
                    );
                  })()}
                </svg>
              </div>

              {/* Hovered Sensor Timestamp Telemetry Bar */}
              <div
                className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${ui.subCard}`}
              >
                <span className="font-mono font-bold">
                  Telemetry @ {IOT_TIMESTAMPS[hoveredIotIdx]} UTC:
                </span>
                <div className="flex flex-wrap items-center gap-4 font-mono">
                  <span>
                    Temp:{' '}
                    <strong
                      className={
                        activeIotContainer.tempSeries[hoveredIotIdx] >
                        activeIotContainer.maxSafe
                          ? ui.roseText
                          : ui.cyanText
                      }
                    >
                      {activeIotContainer.tempSeries[hoveredIotIdx]}°C
                    </strong>
                  </span>
                  <span>
                    Humidity:{' '}
                    <strong className={ui.emeraldText}>
                      {activeIotContainer.humiditySeries[hoveredIotIdx]}% RH
                    </strong>
                  </span>
                  <span>
                    Shock:{' '}
                    <strong>
                      {activeIotContainer.shockSeries[hoveredIotIdx]} g
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Right 4 Columns: 4 Live IoT Sensor Cards & Compliance Log */}
            <div className="xl:col-span-4 space-y-4">
              <div className={`rounded-2xl border p-4 space-y-3.5 ${ui.card}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">
                    Live Container Sensor Array
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      activeIotContainer.isAlert
                        ? 'bg-[#F43F5E]/20 text-[#F43F5E]'
                        : 'bg-[#10B981]/20 text-[#10B981]'
                    }`}
                  >
                    {activeIotContainer.isAlert ? 'ALERT ACTIVE' : 'GDP COMPLIANT'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className={`p-3 rounded-xl border ${ui.subCard}`}>
                    <span className={`text-[10px] uppercase ${ui.muted}`}>
                      Probe Temp
                    </span>
                    <p
                      className={`text-lg font-mono font-extrabold mt-0.5 ${
                        activeIotContainer.isAlert ? ui.roseText : ui.cyanText
                      }`}
                    >
                      {activeIotContainer.liveTemp}°C
                    </p>
                  </div>

                  <div className={`p-3 rounded-xl border ${ui.subCard}`}>
                    <span className={`text-[10px] uppercase ${ui.muted}`}>
                      Relative Humidity
                    </span>
                    <p
                      className={`text-lg font-mono font-extrabold mt-0.5 ${ui.emeraldText}`}
                    >
                      {activeIotContainer.nominalHumidity}%
                    </p>
                  </div>

                  <div className={`p-3 rounded-xl border ${ui.subCard}`}>
                    <span className={`text-[10px] uppercase ${ui.muted}`}>
                      G-Force Shock / Tilt
                    </span>
                    <p className="text-lg font-mono font-extrabold mt-0.5">
                      {activeIotContainer.nominalShockG} g
                    </p>
                  </div>

                  <div className={`p-3 rounded-xl border ${ui.subCard}`}>
                    <span className={`text-[10px] uppercase ${ui.muted}`}>
                      Door Smart Seal
                    </span>
                    <p
                      className={`text-xs font-mono font-extrabold mt-1.5 ${ui.emeraldText}`}
                    >
                      {activeIotContainer.sealHash}
                    </p>
                  </div>
                </div>

                <div
                  className={`p-3 rounded-xl border text-xs space-y-1 ${ui.subCard}`}
                >
                  <p className="font-bold">Automated Cold-Chain Safeguard</p>
                  <p className={`text-[11px] leading-relaxed ${ui.muted}`}>
                    {activeIotContainer.isAlert
                      ? 'Excursion detected at 16:00 UTC (+3.1°C). Dual-redundant Carrier PrimeLINE compressor ramped to 100% duty cycle, restoring setpoint within 28 minutes.'
                      : `Continuous 60-second satellite telemetry active for ${activeIotContainer.cargo}. Zero door-seal tamper events or excessive shock impulses recorded.`}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ====================================================================
            MODULE 3 — PRACTICAL LANDED COST, FREIGHT MODE & CUSTOMS DUTY CALCULATOR
           ==================================================================== */}
        {activeTab === 'landed-cost' && (
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Left 6 Columns: Shipment Parameters & HS Tariff Configurator */}
            <div
              className={`xl:col-span-6 rounded-2xl border p-4 space-y-3.5 ${ui.card}`}
            >
              <div className="flex items-center gap-2">
                <Calculator className={`w-4 h-4 ${ui.cyanText}`} />
                <div>
                  <h2 className="text-sm sm:text-base font-bold">
                    Landed Cost, Freight Mode &amp; Customs Tariff Calculator
                  </h2>
                  <p className={`text-xs ${ui.muted}`}>
                    Model total door-to-door landed cost, customs duty &amp;
                    per-unit margin across global trade lanes
                  </p>
                </div>
              </div>

              {/* Corridor & Product Category Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className={`p-3 rounded-xl border ${ui.subCard}`}>
                  <label className={`block text-[10px] font-bold uppercase mb-1 ${ui.muted}`}>
                    Origin → Destination Corridor
                  </label>
                  <select
                    value={calcInputs.corridorId}
                    onChange={(e) =>
                      setCalcInputs((c) => ({
                        ...c,
                        corridorId: e.target.value,
                      }))
                    }
                    className={`w-full text-xs font-bold p-2 rounded-lg border outline-none ${
                      isDark
                        ? 'bg-[#0C1220] border-[#243352] text-[#F1F5F9]'
                        : 'bg-white border-[#CBD5E1] text-[#0F172A]'
                    }`}
                  >
                    {TRADE_CORRIDORS.map((cor) => (
                      <option key={cor.id} value={cor.id}>
                        {cor.label} ({cor.distanceNm.toLocaleString()} nm)
                      </option>
                    ))}
                  </select>
                </div>

                <div className={`p-3 rounded-xl border ${ui.subCard}`}>
                  <label className={`block text-[10px] font-bold uppercase mb-1 ${ui.muted}`}>
                    Product Category / HS Code
                  </label>
                  <select
                    value={calcInputs.categoryId}
                    onChange={(e) => {
                      const cat = PRODUCT_HS_CATEGORIES.find(
                        (p) => p.id === e.target.value
                      );
                      setCalcInputs((c) => ({
                        ...c,
                        categoryId: e.target.value,
                        dutyRatePct: cat ? cat.defaultDuty : c.dutyRatePct,
                      }));
                    }}
                    className={`w-full text-xs font-bold p-2 rounded-lg border outline-none ${
                      isDark
                        ? 'bg-[#0C1220] border-[#243352] text-[#F1F5F9]'
                        : 'bg-white border-[#CBD5E1] text-[#0F172A]'
                    }`}
                  >
                    {PRODUCT_HS_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Freight Mode Toggle Pills */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'ocean', label: 'Ocean FCL', icon: Ship },
                  { id: 'hybrid', label: 'Sea-Air Hybrid', icon: Layers },
                  { id: 'air', label: 'Air Express', icon: Plane },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = calcInputs.freightMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setCalcInputs((c) => ({ ...c, freightMode: m.id }))
                      }
                      className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        active
                          ? 'bg-[#38BDF8] text-slate-950 border-[#7DD3FC]'
                          : `${ui.subCard} ${ui.hover}`
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Sliders: Cargo Value ($10k-$500k), Weight (kg), HS Duty Rate (0%-25%) */}
              <div className="space-y-2.5">
                <div className={`p-3 rounded-xl border ${ui.subCard}`}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-bold">Commercial Cargo Value</span>
                    <span className={`font-mono font-extrabold ${ui.emeraldText}`}>
                      ${calcInputs.cargoValue.toLocaleString()}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10000"
                    max="500000"
                    step="5000"
                    value={calcInputs.cargoValue}
                    onChange={(e) =>
                      setCalcInputs((c) => ({
                        ...c,
                        cargoValue: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[#10B981] cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className={`p-3 rounded-xl border ${ui.subCard}`}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-bold">Total Weight</span>
                      <span className={`font-mono font-extrabold ${ui.cyanText}`}>
                        {calcInputs.weightKg.toLocaleString()} kg
                      </span>
                    </div>
                    <input
                      type="range"
                      min="250"
                      max="25000"
                      step="250"
                      value={calcInputs.weightKg}
                      onChange={(e) =>
                        setCalcInputs((c) => ({
                          ...c,
                          weightKg: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#38BDF8] cursor-pointer"
                    />
                  </div>

                  <div className={`p-3 rounded-xl border ${ui.subCard}`}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-bold">Unit Quantity</span>
                      <span className="font-mono font-extrabold">
                        {calcInputs.unitCount.toLocaleString()} units
                      </span>
                    </div>
                    <input
                      type="range"
                      min="50"
                      max="5000"
                      step="50"
                      value={calcInputs.unitCount}
                      onChange={(e) =>
                        setCalcInputs((c) => ({
                          ...c,
                          unitCount: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#38BDF8] cursor-pointer"
                    />
                  </div>
                </div>

                <div className={`p-3 rounded-xl border ${ui.subCard}`}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-bold">
                      Customs Tariff / HS Duty Rate
                    </span>
                    <span className={`font-mono font-extrabold ${ui.amberText}`}>
                      {calcInputs.dutyRatePct.toFixed(1)}% Ad Valorem
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="25"
                    step="0.5"
                    value={calcInputs.dutyRatePct}
                    onChange={(e) =>
                      setCalcInputs((c) => ({
                        ...c,
                        dutyRatePct: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[#F59E0B] cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Right 6 Columns: Itemized Landed Cost Breakdown & Mode Comparison */}
            <div className="xl:col-span-6 space-y-4">
              <div className={`rounded-2xl border p-4 space-y-4 ${ui.card}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm sm:text-base font-bold">
                    Total Landed Cost &amp; Unit Economics
                  </h3>
                  <span
                    className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-bold ${ui.subCard} ${ui.cyanText}`}
                  >
                    Est. Transit: {landedCostSummary.active.days} Days
                  </span>
                </div>

                {/* Primary Total Landed Cost & Cost Per Unit Banner */}
                <div className="grid grid-cols-2 gap-3">
                  <div className={`p-3.5 rounded-xl border ${ui.subCard}`}>
                    <span className={`text-[10px] font-mono uppercase ${ui.muted}`}>
                      Total Landed Cost
                    </span>
                    <p
                      className={`text-2xl font-mono font-extrabold mt-1 ${ui.emeraldText}`}
                    >
                      ${landedCostSummary.active.totalLanded.toLocaleString()}
                    </p>
                  </div>
                  <div className={`p-3.5 rounded-xl border ${ui.subCard}`}>
                    <span className={`text-[10px] font-mono uppercase ${ui.muted}`}>
                      Landed Cost Per Unit
                    </span>
                    <p
                      className={`text-2xl font-mono font-extrabold mt-1 ${ui.cyanText}`}
                    >
                      ${landedCostSummary.active.perUnit.toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Itemized Ledger */}
                <div className="space-y-2 text-xs">
                  <div
                    className={`p-2.5 rounded-xl border flex justify-between ${ui.subCard}`}
                  >
                    <span className={ui.muted}>Commercial Invoice Value</span>
                    <span className="font-mono font-bold">
                      ${calcInputs.cargoValue.toLocaleString()}
                    </span>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl border flex justify-between ${ui.subCard}`}
                  >
                    <span className={ui.muted}>
                      Base Freight &amp; Fuel Surcharge (BAF/FSC)
                    </span>
                    <span className="font-mono font-bold">
                      ${landedCostSummary.active.baseFreight.toLocaleString()}
                    </span>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl border flex justify-between ${ui.subCard}`}
                  >
                    <span className={ui.muted}>
                      All-Risk Marine Cargo Insurance
                    </span>
                    <span className="font-mono font-bold">
                      ${landedCostSummary.active.insurance.toLocaleString()}
                    </span>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl border flex justify-between ${ui.subCard}`}
                  >
                    <span className={ui.muted}>
                      Estimated Customs Duty &amp; Brokerage (
                      {calcInputs.dutyRatePct.toFixed(1)}%)
                    </span>
                    <span className={`font-mono font-bold ${ui.amberText}`}>
                      ${landedCostSummary.active.customsDuty.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Side-by-Side Ocean vs Sea-Air Hybrid vs Air Express Comparison */}
                <div className="space-y-2">
                  <p className="text-xs font-bold">
                    Side-by-Side Modal Comparison ({landedCostSummary.corridor.label})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      {
                        label: 'Ocean FCL',
                        data: landedCostSummary.ocean,
                      },
                      {
                        label: 'Sea-Air Hybrid',
                        data: landedCostSummary.hybrid,
                      },
                      {
                        label: 'Air Express',
                        data: landedCostSummary.air,
                      },
                    ].map((col) => {
                      const isCurrent =
                        calcInputs.freightMode === col.data.modeKey;
                      return (
                        <button
                          key={col.label}
                          type="button"
                          onClick={() =>
                            setCalcInputs((c) => ({
                              ...c,
                              freightMode: col.data.modeKey,
                            }))
                          }
                          className={`p-3 rounded-xl border text-left transition-all ${
                            isCurrent
                              ? 'border-[#38BDF8] bg-[#38BDF8]/15'
                              : `${ui.subCard} ${ui.hover}`
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold">
                              {col.label}
                            </span>
                            <span className={`text-[10px] font-mono ${ui.cyanText}`}>
                              {col.data.days}d
                            </span>
                          </div>
                          <p className="text-sm font-mono font-extrabold mt-1">
                            ${col.data.totalLanded.toLocaleString()}
                          </p>
                          <p className={`text-[10px] font-mono mt-0.5 ${ui.muted}`}>
                            Freight: ${col.data.baseFreight.toLocaleString()} •{' '}
                            {col.data.co2Tons}t CO2
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ====================================================================
            MODULE 4 — GLOBAL PORT CONGESTION & CARRIER SLA SCORECARD
           ==================================================================== */}
        {activeTab === 'ports' && (
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Left 7 Columns: Global Port Dwell-Time & Queue Monitor */}
            <div
              className={`xl:col-span-7 rounded-2xl border p-4 space-y-4 ${ui.card}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Anchor className={`w-4 h-4 ${ui.cyanText}`} />
                  <div>
                    <h2 className="text-sm sm:text-base font-bold">
                      Global Port Congestion &amp; Berth Dwell-Time Monitor
                    </h2>
                    <p className={`text-xs ${ui.muted}`}>
                      Live AIS anchorage queues, crane moves-per-hour (MPH)
                      &amp; yard utilization across 6 gateway ports
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {GLOBAL_PORTS.map((port) => {
                  const isSelected = port.id === selectedPortId;
                  const statusStyle =
                    port.status === 'Optimal'
                      ? 'bg-[#10B981]/15 text-[#10B981]'
                      : port.status === 'Fluid'
                      ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                      : 'bg-[#F59E0B]/15 text-[#F59E0B]';

                  return (
                    <button
                      key={port.id}
                      type="button"
                      onClick={() => setSelectedPortId(port.id)}
                      className={`p-3.5 rounded-xl border text-left space-y-2 transition-all ${
                        isSelected
                          ? isDark
                            ? 'bg-[#14223B] border-[#38BDF8]'
                            : 'bg-[#E0F2FE] border-[#0284C7]'
                          : `${ui.subCard} ${ui.hover}`
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold">{port.name}</p>
                          <p className={`text-[10px] ${ui.muted}`}>
                            {port.country}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusStyle}`}
                        >
                          {port.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 pt-1 text-[11px] font-mono">
                        <div>
                          <span className={`block text-[9px] ${ui.muted}`}>
                            QUEUE
                          </span>
                          <strong>{port.vesselQueue} ships</strong>
                        </div>
                        <div>
                          <span className={`block text-[9px] ${ui.muted}`}>
                            DWELL
                          </span>
                          <strong>{port.avgDwellDays}d</strong>
                        </div>
                        <div>
                          <span className={`block text-[9px] ${ui.muted}`}>
                            CRANE
                          </span>
                          <strong>{port.craneMph} MPH</strong>
                        </div>
                      </div>

                      {/* Yard Utilization Bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-mono">
                          <span className={ui.muted}>Yard Utilization</span>
                          <span>{port.utilizationPct}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-800/70 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              port.utilizationPct > 88
                                ? 'bg-[#F59E0B]'
                                : 'bg-[#10B981]'
                            }`}
                            style={{ width: `${port.utilizationPct}%` }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right 5 Columns: Filterable Carrier On-Time Performance Leaderboard */}
            <div
              className={`xl:col-span-5 rounded-2xl border p-4 space-y-3.5 ${ui.card}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className={`w-4 h-4 ${ui.emeraldText}`} />
                  <h3 className="text-sm font-bold">
                    Carrier On-Time SLA Leaderboard
                  </h3>
                </div>

                <div className="flex items-center gap-1">
                  {['ALL', 'Ocean FCL', 'Air Express', 'Rail Intermodal'].map(
                    (mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setCarrierModeFilter(mode)}
                        className={`px-2 py-1 rounded-lg border text-[10px] font-bold transition-colors ${
                          carrierModeFilter === mode
                            ? 'bg-[#38BDF8] text-slate-950 border-[#7DD3FC]'
                            : `${ui.subCard} ${ui.muted} ${ui.hover}`
                        }`}
                      >
                        {mode === 'ALL' ? 'All' : mode.split(' ')[0]}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                {CARRIER_SCORECARDS.filter(
                  (c) =>
                    carrierModeFilter === 'ALL' || c.mode === carrierModeFilter
                ).map((item) => (
                  <div
                    key={item.carrier}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${ui.subCard}`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-mono font-extrabold ${ui.cyanText}`}
                        >
                          #{item.rank}
                        </span>
                        <span className="text-xs font-bold truncate">
                          {item.carrier}
                        </span>
                      </div>
                      <p className={`text-[10px] mt-0.5 ${ui.muted}`}>
                        {item.mode} • {item.activeLoads} Active Loads • ETA
                        Variance {item.avgVariance}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-sm font-mono font-extrabold block ${ui.emeraldText}`}
                      >
                        {item.onTimePct}%
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#10B981]/15 text-[#10B981]">
                        SLA {item.scheduleReliability}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ======================================================================
          AI OPS BRIEF EXECUTIVE MODAL
         ====================================================================== */}
      {opsBriefOpen && (
        <div
          onClick={() => setOpsBriefOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xl rounded-2xl border p-6 shadow-2xl space-y-4 ${ui.card}`}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-700/40">
              <div>
                <span className={`text-[10px] font-mono uppercase ${ui.cyanText}`}>
                  AeroFreight OS • Autonomous Control Tower Intelligence
                </span>
                <h2 className="text-lg font-bold mt-0.5">
                  Executive Supply Chain &amp; Corridor Operations Brief
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpsBriefOpen(false)}
                className={`p-1.5 rounded-lg ${ui.hover}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className={`p-4 rounded-xl border space-y-2.5 text-xs ${ui.subCard}`}
            >
              <p className="leading-relaxed">
                Currently tracking <strong>148 Active Containers</strong> across
                6 intercontinental trade corridors representing{' '}
                <strong className={ui.cyanText}>
                  {executiveKpis.cargoValue}
                </strong>{' '}
                in insured cargo value. Network SLA stands at{' '}
                <strong className={ui.emeraldText}>
                  {executiveKpis.slaBadge}
                </strong>{' '}
                with an average door-to-door transit lead time of{' '}
                <strong>{executiveKpis.leadTime}</strong>.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                <div className={`p-2 rounded-lg border ${ui.card}`}>
                  <span className={`block text-[9px] ${ui.muted}`}>
                    DELAYED SHIPMENTS
                  </span>
                  <strong
                    className={
                      executiveKpis.atRiskStatus === 'critical'
                        ? ui.roseText
                        : ui.emeraldText
                    }
                  >
                    {executiveKpis.atRiskLabel}
                  </strong>
                </div>
                <div className={`p-2 rounded-lg border ${ui.card}`}>
                  <span className={`block text-[9px] ${ui.muted}`}>
                    SCOPE 3 EMISSIONS
                  </span>
                  <strong className={ui.emeraldText}>
                    {executiveKpis.emissions}
                  </strong>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCopyOpsBrief}
                className="flex-1 py-2.5 px-4 rounded-xl font-bold text-xs bg-gradient-to-r from-[#38BDF8] to-[#10B981] text-slate-950 flex items-center justify-center gap-1.5 hover:opacity-95"
              >
                <Check className="w-4 h-4" />
                <span>Copy AI Ops Brief</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadOpsBrief}
                className={`py-2.5 px-4 rounded-xl border font-semibold text-xs flex items-center justify-center gap-1.5 ${ui.subCard} ${ui.hover}`}
              >
                <ChevronRight className="w-3.5 h-3.5" />
                <span>Download Brief (.txt)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          AEROFREIGHT OS CONTROL TOWER GUIDE MODAL
         ====================================================================== */}
      {guideOpen && (
        <div
          onClick={() => setGuideOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl space-y-4 ${ui.card}`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-700/40">
              <h2 className="text-base font-bold">
                AeroFreight OS — Control Tower Tour
              </h2>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className={`p-1.5 rounded-lg ${ui.hover}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ul className="space-y-2.5 text-xs leading-relaxed">
              <li>
                <strong className={ui.cyanText}>
                  01. Live Trade Map &amp; Re-Routing:
                </strong>{' '}
                Track 6 live Ocean, Air &amp; Rail shipments on a 60fps global
                radar canvas, click any vessel to inspect customs milestones, and
                trigger disruptions + AI Sea-Air re-routing.
              </li>
              <li>
                <strong className={ui.emeraldText}>
                  02. Cold-Chain &amp; IoT Sensors:
                </strong>{' '}
                Inspect satellite temperature, humidity, G-force shock &amp;
                tamper-proof smart seals, and simulate a thermal excursion alert.
              </li>
              <li>
                <strong className={ui.amberText}>
                  03. Landed Cost &amp; Tariff Calc:
                </strong>{' '}
                Calculate commercial freight, marine insurance, HS customs
                duties, and unit economics across Ocean, Air, and Sea-Air Hybrid.
              </li>
              <li>
                <strong className={ui.roseText}>
                  04. Ports &amp; Carrier SLAs:
                </strong>{' '}
                Monitor global port anchorage queues, dwell days, crane MPH, and
                carrier on-time performance rankings.
              </li>
            </ul>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#38BDF8] text-slate-950"
              >
                Enter Control Tower
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}