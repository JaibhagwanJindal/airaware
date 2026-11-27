import { z } from 'zod';
import type {
  ChecklistAction,
  CommunityInitiative,
  DemoLocationSnapshot,
  EducationNote,
  RecommendationCategory,
  RecommendationItem,
} from '@/types/air-quality';

export const pollutantSchema = z.object({
  code: z.enum(['PM2.5', 'PM10', 'NO₂', 'SO₂', 'CO', 'O₃']),
  name: z.string().min(1),
  value: z.number().nonnegative(),
  unit: z.string().min(1),
  status: z.enum(['Good', 'Moderate', 'Elevated', 'High']),
  contextLabel: z.string().min(1),
  indicatorPercent: z.number().min(0).max(100),
});

export const demoLocationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  regionLabel: z.string().min(1),
  seasonNote: z.string().min(1),
  aqi: z.number().min(0).max(500),
  aqiScale: z.string().min(1),
  updatedLabel: z.string().min(1),
  headline: z.string().min(1),
  description: z.string().min(1),
  trendSummary: z.string().min(1),
  pollutants: z.array(pollutantSchema).length(6),
  hourlyTrend: z
    .array(
      z.object({
        time: z.string().min(1),
        aqi: z.number().min(0).max(500),
        pm25: z.number().nonnegative(),
      }),
    )
    .min(6),
  aiInsight: z.object({
    summary: z.string().min(1),
    drivers: z.array(z.string().min(1)).min(2),
    routineFocus: z.string().min(1),
    methodologyNote: z.string().min(1),
  }),
});

export const RECOMMENDATION_CATEGORIES: readonly RecommendationCategory[] = [
  'Outdoor Activities',
  'Indoor Protection',
  'Travel',
  'Home Environment',
] as const;

export const demoLocations: DemoLocationSnapshot[] = [
  {
    id: 'new-delhi',
    name: 'New Delhi, India',
    regionLabel: 'Indo-Gangetic Basin · Winter Scenario',
    seasonNote: 'Sample winter smog pattern',
    aqi: 286,
    aqiScale: 'Demo NAQI Scale (0–500)',
    updatedLabel: 'Demo scenario · Live provider not connected',
    headline: 'Take outdoor exertion a little easier.',
    description:
      'In this illustrative winter smog scenario, fine particulates are elevated during cool morning and evening hours.',
    trendSummary: 'Slight midday dispersion expected in this demo curve',
    pollutants: [
      {
        code: 'PM2.5',
        name: 'Fine Particulates',
        value: 136.4,
        unit: 'µg/m³',
        status: 'High',
        contextLabel: 'Primary winter haze driver',
        indicatorPercent: 82,
      },
      {
        code: 'PM10',
        name: 'Coarse Particulates',
        value: 211,
        unit: 'µg/m³',
        status: 'High',
        contextLabel: 'Road dust & suspended grit',
        indicatorPercent: 76,
      },
      {
        code: 'NO₂',
        name: 'Nitrogen Dioxide',
        value: 42,
        unit: 'µg/m³',
        status: 'Moderate',
        contextLabel: 'Corridor traffic indicator',
        indicatorPercent: 48,
      },
      {
        code: 'SO₂',
        name: 'Sulfur Dioxide',
        value: 16,
        unit: 'µg/m³',
        status: 'Good',
        contextLabel: 'Low regional combustion spike',
        indicatorPercent: 22,
      },
      {
        code: 'CO',
        name: 'Carbon Monoxide',
        value: 1.8,
        unit: 'mg/m³',
        status: 'Moderate',
        contextLabel: 'Peak-hour fuel combustion',
        indicatorPercent: 44,
      },
      {
        code: 'O₃',
        name: 'Ground-Level Ozone',
        value: 18,
        unit: 'µg/m³',
        status: 'Good',
        contextLabel: 'Lower under cool haze cover',
        indicatorPercent: 20,
      },
    ],
    hourlyTrend: [
      { time: '6 AM', aqi: 308, pm25: 164 },
      { time: '8 AM', aqi: 326, pm25: 181 },
      { time: '10 AM', aqi: 298, pm25: 158 },
      { time: '12 PM', aqi: 264, pm25: 129 },
      { time: '2 PM', aqi: 248, pm25: 118 },
      { time: '4 PM', aqi: 262, pm25: 126 },
      { time: '6 PM', aqi: 286, pm25: 146 },
      { time: '8 PM', aqi: 314, pm25: 169 },
      { time: '10 PM', aqi: 296, pm25: 152 },
    ],
    aiInsight: {
      summary:
        'Air quality is in the Poor range in this demo scenario. Sensitive individuals and children may prefer lighter outdoor activity, while midday hours typically offer slightly better dispersion than early morning or late evening.',
      drivers: [
        'Cool overnight air traps PM2.5 and PM10 closer to street level (temperature inversion pattern).',
        'Morning and evening commute peaks elevate NO₂ and CO near busy intersections.',
        'Indoor air stays noticeably cleaner when windows remain sealed during peak haze hours.',
      ],
      routineFocus:
        'Schedule essential outdoor errands between 12 PM and 4 PM in this sample curve, and shift vigorous exercise indoors.',
      methodologyNote:
        'Example explanation only — Phase 2 will connect live AQI feeds and Gemini personalization grounded in real station data.',
    },
  },
  {
    id: 'beijing',
    name: 'Beijing, China',
    regionLabel: 'Northern Plain · Moderate Haze Scenario',
    seasonNote: 'Sample transitional breeze pattern',
    aqi: 142,
    aqiScale: 'Demo NAQI Scale (0–500)',
    updatedLabel: 'Demo scenario · Live provider not connected',
    headline: 'Keep plans flexible for sensitive family members.',
    description:
      'Air quality is currently in the moderate range in this demo scenario. Sensitive individuals may prefer lighter outdoor activity if conditions worsen.',
    trendSummary: 'Gradual afternoon clearing in this sample pattern',
    pollutants: [
      {
        code: 'PM2.5',
        name: 'Fine Particulates',
        value: 54.2,
        unit: 'µg/m³',
        status: 'Elevated',
        contextLabel: 'Moderate fine-particle load',
        indicatorPercent: 52,
      },
      {
        code: 'PM10',
        name: 'Coarse Particulates',
        value: 96,
        unit: 'µg/m³',
        status: 'Moderate',
        contextLabel: 'Urban windborne dust',
        indicatorPercent: 45,
      },
      {
        code: 'NO₂',
        name: 'Nitrogen Dioxide',
        value: 38,
        unit: 'µg/m³',
        status: 'Moderate',
        contextLabel: 'Commuter arterial traffic',
        indicatorPercent: 42,
      },
      {
        code: 'SO₂',
        name: 'Sulfur Dioxide',
        value: 11,
        unit: 'µg/m³',
        status: 'Good',
        contextLabel: 'Within low baseline band',
        indicatorPercent: 16,
      },
      {
        code: 'CO',
        name: 'Carbon Monoxide',
        value: 1.1,
        unit: 'mg/m³',
        status: 'Good',
        contextLabel: 'Steady urban background',
        indicatorPercent: 28,
      },
      {
        code: 'O₃',
        name: 'Ground-Level Ozone',
        value: 34,
        unit: 'µg/m³',
        status: 'Good',
        contextLabel: 'Mild daytime photochemical level',
        indicatorPercent: 32,
      },
    ],
    hourlyTrend: [
      { time: '6 AM', aqi: 162, pm25: 68 },
      { time: '8 AM', aqi: 171, pm25: 74 },
      { time: '10 AM', aqi: 158, pm25: 63 },
      { time: '12 PM', aqi: 142, pm25: 54 },
      { time: '2 PM', aqi: 128, pm25: 46 },
      { time: '4 PM', aqi: 119, pm25: 41 },
      { time: '6 PM', aqi: 134, pm25: 49 },
      { time: '8 PM', aqi: 146, pm25: 57 },
      { time: '10 PM', aqi: 139, pm25: 52 },
    ],
    aiInsight: {
      summary:
        'Air quality is currently in the moderate range in this demo scenario. Sensitive individuals may prefer lighter outdoor activity if conditions worsen. Check updated local readings before making decisions.',
      drivers: [
        'Moderate PM2.5 accumulation in early morning eases as afternoon winds pick up.',
        'Brief cross-ventilation works best during the lower midday band shown in the demo chart.',
        'Transit and consolidated errands help avoid adding tailpipe emissions during stagnant hours.',
      ],
      routineFocus:
        'Use the afternoon window for short outdoor walks and run kitchen exhaust fans while cooking.',
      methodologyNote:
        'Example explanation only — Phase 2 will connect live AQI feeds and Gemini personalization grounded in real station data.',
    },
  },
  {
    id: 'lahore',
    name: 'Lahore, Pakistan',
    regionLabel: 'Punjab Plain · Dense Fog & Smog Demo',
    seasonNote: 'Sample severe inversion episode',
    aqi: 346,
    aqiScale: 'Demo NAQI Scale (0–500)',
    updatedLabel: 'Demo scenario · Live provider not connected',
    headline: 'Prioritize cleaner indoor air routines today.',
    description:
      'In this illustrative high-smog scenario, calm winds keep fine particulate matter concentrated near ground level.',
    trendSummary: 'Elevated throughout evening hours in this demo',
    pollutants: [
      {
        code: 'PM2.5',
        name: 'Fine Particulates',
        value: 172.5,
        unit: 'µg/m³',
        status: 'High',
        contextLabel: 'Dense winter smog accumulation',
        indicatorPercent: 92,
      },
      {
        code: 'PM10',
        name: 'Coarse Particulates',
        value: 258,
        unit: 'µg/m³',
        status: 'High',
        contextLabel: 'Heavy regional dust mix',
        indicatorPercent: 86,
      },
      {
        code: 'NO₂',
        name: 'Nitrogen Dioxide',
        value: 51,
        unit: 'µg/m³',
        status: 'Elevated',
        contextLabel: 'Dense slow-moving traffic',
        indicatorPercent: 58,
      },
      {
        code: 'SO₂',
        name: 'Sulfur Dioxide',
        value: 22,
        unit: 'µg/m³',
        status: 'Moderate',
        contextLabel: 'Regional fuel & heating sources',
        indicatorPercent: 34,
      },
      {
        code: 'CO',
        name: 'Carbon Monoxide',
        value: 2.3,
        unit: 'mg/m³',
        status: 'Elevated',
        contextLabel: 'Idling & congestion corridors',
        indicatorPercent: 56,
      },
      {
        code: 'O₃',
        name: 'Ground-Level Ozone',
        value: 14,
        unit: 'µg/m³',
        status: 'Good',
        contextLabel: 'Suppressed under low sunlight',
        indicatorPercent: 16,
      },
    ],
    hourlyTrend: [
      { time: '6 AM', aqi: 368, pm25: 192 },
      { time: '8 AM', aqi: 382, pm25: 204 },
      { time: '10 AM', aqi: 356, pm25: 181 },
      { time: '12 PM', aqi: 329, pm25: 159 },
      { time: '2 PM', aqi: 318, pm25: 149 },
      { time: '4 PM', aqi: 334, pm25: 164 },
      { time: '6 PM', aqi: 352, pm25: 178 },
      { time: '8 PM', aqi: 374, pm25: 198 },
      { time: '10 PM', aqi: 360, pm25: 185 },
    ],
    aiInsight: {
      summary:
        'This demo scenario sits in the Very Poor band. Keeping strenuous activities indoors, sealing window drafts, and minimizing indoor combustion sources are practical priorities.',
      drivers: [
        'Low wind speed and high humidity trap fine aerosols near the surface.',
        'Keeping a dedicated clean-air bedroom helps lower overnight exposure.',
        'Cutting non-essential vehicle trips reduces local street-level emissions.',
      ],
      routineFocus:
        'Focus on indoor air filtration, damp-mopping settled dust instead of dry sweeping, and grouping essential trips.',
      methodologyNote:
        'Example explanation only — Phase 2 will connect live AQI feeds and Gemini personalization grounded in real station data.',
    },
  },
  {
    id: 'london',
    name: 'London, UK',
    regionLabel: 'Thames Basin · Satisfactory Demo',
    seasonNote: 'Sample breezy urban day',
    aqi: 68,
    aqiScale: 'Demo NAQI Scale (0–500)',
    updatedLabel: 'Demo scenario · Live provider not connected',
    headline: 'Generally comfortable for everyday routines.',
    description:
      'In this illustrative scenario, steady breeze keeps particulate levels low, with mild roadside traffic fluctuations.',
    trendSummary: 'Stable satisfactory conditions across demo day',
    pollutants: [
      {
        code: 'PM2.5',
        name: 'Fine Particulates',
        value: 18.2,
        unit: 'µg/m³',
        status: 'Good',
        contextLabel: 'Low fine-particle density',
        indicatorPercent: 24,
      },
      {
        code: 'PM10',
        name: 'Coarse Particulates',
        value: 31,
        unit: 'µg/m³',
        status: 'Good',
        contextLabel: 'Well below elevated band',
        indicatorPercent: 22,
      },
      {
        code: 'NO₂',
        name: 'Nitrogen Dioxide',
        value: 29,
        unit: 'µg/m³',
        status: 'Moderate',
        contextLabel: 'Higher along main bus corridors',
        indicatorPercent: 34,
      },
      {
        code: 'SO₂',
        name: 'Sulfur Dioxide',
        value: 6,
        unit: 'µg/m³',
        status: 'Good',
        contextLabel: 'Minimal urban background',
        indicatorPercent: 10,
      },
      {
        code: 'CO',
        name: 'Carbon Monoxide',
        value: 0.5,
        unit: 'mg/m³',
        status: 'Good',
        contextLabel: 'Low baseline reading',
        indicatorPercent: 14,
      },
      {
        code: 'O₃',
        name: 'Ground-Level Ozone',
        value: 44,
        unit: 'µg/m³',
        status: 'Good',
        contextLabel: 'Normal daytime background',
        indicatorPercent: 38,
      },
    ],
    hourlyTrend: [
      { time: '6 AM', aqi: 62, pm25: 16 },
      { time: '8 AM', aqi: 74, pm25: 21 },
      { time: '10 AM', aqi: 70, pm25: 19 },
      { time: '12 PM', aqi: 65, pm25: 17 },
      { time: '2 PM', aqi: 61, pm25: 15 },
      { time: '4 PM', aqi: 66, pm25: 18 },
      { time: '6 PM', aqi: 72, pm25: 20 },
      { time: '8 PM', aqi: 68, pm25: 18 },
      { time: '10 PM', aqi: 64, pm25: 16 },
    ],
    aiInsight: {
      summary:
        'Air quality sits in the Satisfactory band in this demo scenario. Normal outdoor play and walking routes are suitable, with side-street paths offering lower roadside NO₂ than main roads.',
      drivers: [
        'Breezy conditions prevent particulate buildup.',
        'Roadside NO₂ peaks modestly during morning and evening school/commute hours.',
        'Great window for natural indoor ventilation and energy-saving habits.',
      ],
      routineFocus:
        'Take quiet residential side streets for walks and ventilate living rooms during mid-afternoon.',
      methodologyNote:
        'Example explanation only — Phase 2 will connect live AQI feeds and Gemini personalization grounded in real station data.',
    },
  },
];

export const demoRecommendations: RecommendationItem[] = [
  {
    id: 'out-1',
    category: 'Outdoor Activities',
    title: 'Move vigorous workouts indoors during peak haze',
    description:
      'Choose indoor stretching, yoga, or strength work instead of running beside busy arterial roads.',
    whyItHelps:
      'Higher breathing rates during intense exercise draw more airborne particles deeper into airways.',
    impactNote:
      'Helps reduce personal exposure during peak particulate hours without skipping daily movement.',
    priority: 'High',
  },
  {
    id: 'out-2',
    category: 'Outdoor Activities',
    title: 'Pick quieter side streets for family walks',
    description:
      'When outdoor air is moderate or satisfactory, route walks one block away from heavy traffic corridors.',
    whyItHelps:
      'Traffic-related pollutants like NO₂ and exhaust particles drop noticeably even a short distance from main roads.',
    impactNote:
      'Supports lower exposure for strollers and children walking to school.',
    priority: 'Medium',
  },
  {
    id: 'in-1',
    category: 'Indoor Protection',
    title: 'Set up one cleaner-air room for rest',
    description:
      'Keep windows closed during smog peaks, seal obvious door drafts, and run an appropriately sized HEPA purifier if available.',
    whyItHelps:
      'Concentrating filtration in one bedroom or family room keeps air exchange manageable and effective.',
    impactNote:
      'Can lower indoor particle levels noticeably; effectiveness depends on room volume and filter maintenance.',
    priority: 'High',
  },
  {
    id: 'in-2',
    category: 'Indoor Protection',
    title: 'Damp-mop hard floors instead of dry sweeping',
    description:
      'Use a damp microfiber cloth or mop to pick up settled indoor dust rather than dry brooms.',
    whyItHelps:
      'Dry sweeping resuspends fine settled particles back into household breathing zones.',
    impactNote:
      'Keeps settled dust out of indoor air circulation with zero extra equipment.',
    priority: 'Low',
  },
  {
    id: 'travel-1',
    category: 'Travel',
    title: 'Combine short errands into a single trip',
    description:
      'Group school drop-offs, groceries, and local errands or choose transit/carpooling when practical.',
    whyItHelps:
      'Cold engine starts produce disproportionate tailpipe emissions compared with consolidated trips.',
    impactNote:
      'Reduces local vehicle miles and shared neighborhood combustion emissions.',
    priority: 'Medium',
  },
  {
    id: 'travel-2',
    category: 'Travel',
    title: 'Use cabin air recirculation in heavy traffic',
    description:
      'Switch vehicle ventilation to recirculate mode when passing congested junctions or tunnels, then refresh in clearer zones.',
    whyItHelps:
      'Recirculation limits immediate intake of concentrated tailpipe exhaust from nearby vehicles.',
    impactNote:
      'Simple cabin setting that lowers short-term in-car particulate spikes.',
    priority: 'Medium',
  },
  {
    id: 'home-1',
    category: 'Home Environment',
    title: 'Avoid indoor smoke sources and vent cooking',
    description:
      'Skip incense, scented candles, and indoor smoking; run a kitchen exhaust hood or lid pans while frying.',
    whyItHelps:
      'Indoor combustion and high-heat cooking are major controllable sources of indoor PM2.5.',
    impactNote:
      'Prevents avoidable indoor particulate spikes during high-smog days when windows stay shut.',
    priority: 'High',
  },
  {
    id: 'home-2',
    category: 'Home Environment',
    title: 'Check air filter cleanliness every two weeks',
    description:
      'Inspect purifier pre-filters or AC mesh screens during winter smog months and vacuum or rinse as instructed.',
    whyItHelps:
      'Clogged pre-filters reduce airflow and strain motors, lowering clean air delivery rates.',
    impactNote:
      'Maintains steady clean-air circulation and extends filter lifespan.',
    priority: 'Low',
  },
];

export const demoChecklistActions: ChecklistAction[] = [
  {
    id: 'chk-1',
    title: 'Check today’s local AQI before planning outdoor play',
    category: 'Outdoor Activities',
    estimatedTime: '1 min',
    impactSummary: 'Sets realistic timing for family outdoor routines',
  },
  {
    id: 'chk-2',
    title: 'Close street-facing windows during morning/evening rush',
    category: 'Indoor Protection',
    estimatedTime: '2 min',
    impactSummary: 'Limits outdoor fine-particle infiltration',
  },
  {
    id: 'chk-3',
    title: 'Run kitchen exhaust fan while cooking dinner',
    category: 'Home Environment',
    estimatedTime: 'During cooking',
    impactSummary: 'Captures indoor cooking particles at the source',
  },
  {
    id: 'chk-4',
    title: 'Bundle two errands or share one school-run ride',
    category: 'Travel',
    estimatedTime: 'Trip planning',
    impactSummary: 'Avoids extra cold-start tailpipe emissions',
  },
  {
    id: 'chk-5',
    title: 'Damp-wipe main living area surfaces before bedtime',
    category: 'Indoor Protection',
    estimatedTime: '5 min',
    impactSummary: 'Removes settled dust without kicking it airborne',
  },
];

export const demoCommunityInitiatives: CommunityInitiative[] = [
  {
    id: 'comm-1',
    title: 'School Gate Idle-Free Morning Pledge',
    scope: 'Neighborhood Example · Illustrative Initiative',
    description:
      'Parents and school coordinators encourage turning off engines while waiting at pickup zones to keep sidewalk air clearer for students.',
    actionIdea: 'Share a friendly carpool schedule with two nearby families.',
    tag: 'Schools & Youth',
  },
  {
    id: 'comm-2',
    title: 'Compost Instead of Leaf Burning',
    scope: 'Community Example · Illustrative Initiative',
    description:
      'Neighborhood gardens collect dry autumn leaves for community mulch rather than open burning, preventing localized smoke plumes.',
    actionIdea: 'Bag dry yard trimmings for municipal green-waste pickup.',
    tag: 'Zero Open Burning',
  },
  {
    id: 'comm-3',
    title: 'Shared DIY Clean-Air Room Guides',
    scope: 'Household Resource · Illustrative Initiative',
    description:
      'Community volunteers translate simple filter sizing and draft-sealing checklists into local languages for multi-generational homes.',
    actionIdea: 'Check window seals in one sleeping room before winter peaks.',
    tag: 'Indoor Equity',
  },
];

export const demoEducationNotes: EducationNote[] = [
  {
    id: 'edu-1',
    title: 'Why winter smog builds overnight',
    summary:
      'Cool ground air often sits beneath a warmer air layer on calm winter nights, acting like a lid that slows dispersion until midday sun warms the surface.',
    takeaway: 'Mid-afternoon often offers cleaner ventilation windows than dawn.',
  },
  {
    id: 'edu-2',
    title: 'PM2.5 vs. PM10 at a glance',
    summary:
      'PM10 includes coarser dust and pollen, while PM2.5 consists of tiny particles under 2.5 micrometers from combustion and secondary haze.',
    takeaway: 'Closed windows and fine filtration matter most when PM2.5 is elevated.',
  },
  {
    id: 'edu-3',
    title: 'Small shifts scale across neighborhoods',
    summary:
      'Individual choices—like combining errands, avoiding open burning, and keeping cooking ventilated—compound when adopted across blocks and schools.',
    takeaway: 'Consistency and shared habits matter more than perfection.',
  },
];

export function validateDemoDataset(): boolean {
  return demoLocations.every((location) => demoLocationSchema.safeParse(location).success);
}
