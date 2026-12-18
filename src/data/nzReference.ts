import type { DogRegion, OriginSuburb } from '../types';

export const ALL_DOG_REGIONS: DogRegion[] = [
  'South Auckland / Franklin',
  'Auckland',
  'Hamilton',
  'Bay of Plenty / Tauranga',
  'Northland / Whangārei',
  'Wellington / Lower North Island',
  'Christchurch / South Island',
];

export const DRIVE_TIMES: Record<OriginSuburb, Record<DogRegion, number>> = {
  Pukekohe: {
    'South Auckland / Franklin': 20,
    Auckland: 45,
    Hamilton: 65,
    'Bay of Plenty / Tauranga': 135,
    'Northland / Whangārei': 165,
    'Wellington / Lower North Island': 420,
    'Christchurch / South Island': 620,
  },
  'Papakura / South Auckland': {
    'South Auckland / Franklin': 15,
    Auckland: 32,
    Hamilton: 80,
    'Bay of Plenty / Tauranga': 145,
    'Northland / Whangārei': 155,
    'Wellington / Lower North Island': 435,
    'Christchurch / South Island': 635,
  },
  'Auckland Central': {
    'South Auckland / Franklin': 40,
    Auckland: 18,
    Hamilton: 100,
    'Bay of Plenty / Tauranga': 165,
    'Northland / Whangārei': 135,
    'Wellington / Lower North Island': 460,
    'Christchurch / South Island': 660,
  },
  Hamilton: {
    'South Auckland / Franklin': 65,
    Auckland: 95,
    Hamilton: 12,
    'Bay of Plenty / Tauranga': 95,
    'Northland / Whangārei': 225,
    'Wellington / Lower North Island': 365,
    'Christchurch / South Island': 570,
  },
};

export function formatTravelTime(mins: number, region: DogRegion): string {
  if (region === 'Christchurch / South Island') {
    return '~90 min flight / courier';
  }
  if (region === 'Wellington / Lower North Island') {
    return '~7h drive or ~70m flight';
  }
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `~${hrs}h ${rem}m drive` : `~${hrs}h drive`;
  }
  return `~${mins} min drive`;
}

export const MEET_QUESTIONS: string[] = [
  'How does the dog react to gentle children running or laughing nearby?',
  'Is there any history of food, toy, or bed guarding?',
  'Can they settle comfortably solo for 4–6 hours during school and work hours?',
  'Are they desexed, microchipped (NZCAR), and up to date with vaccinations?',
];

export interface BreedProfile {
  name: string;
  size: 'Small' | 'Medium';
  shed: 'Low' | 'Medium' | 'High';
  kidScore: string;
  groom: string;
  note: string;
}

export const BREED_GUIDE: BreedProfile[] = [
  {
    name: 'Cavoodle',
    size: 'Small',
    shed: 'Low',
    kidScore: '5/5',
    groom: 'Every 6–8 wks',
    note: 'Gentle, affectionate, thrives in indoor family routines.',
  },
  {
    name: 'Bichon Frise',
    size: 'Small',
    shed: 'Low',
    kidScore: '5/5',
    groom: 'Every 6–8 wks',
    note: 'Cheerful, sturdy enough for respectful kids, minimal shedding.',
  },
  {
    name: 'Mini Schnauzer',
    size: 'Small',
    shed: 'Low',
    kidScore: '4/5',
    groom: 'Every 8 wks',
    note: 'Clever, loyal, playful; may alert-bark at visitors until trained.',
  },
  {
    name: 'Cocker Spaniel',
    size: 'Medium',
    shed: 'Medium',
    kidScore: '5/5',
    groom: 'Brush 2x/wk',
    note: 'Soft-natured, eager to please, enjoys daily coastal or park walks.',
  },
  {
    name: 'Shih Tzu Mix',
    size: 'Small',
    shed: 'Low',
    kidScore: '4/5',
    groom: 'Every 6–8 wks',
    note: 'Calm homebody who enjoys short neighbourhood strolls and couch time.',
  },
  {
    name: 'Beagle Mix',
    size: 'Medium',
    shed: 'High',
    kidScore: '4/5',
    groom: 'Weekly brush',
    note: 'Friendly and goofy; requires secure fencing for scent adventures.',
  },
];

export const ONBOARDING_PHASES = [
  {
    phase: 'First 3 Days — Decompress',
    items: [
      { id: 't1', label: 'Set up quiet crate or bed corner with fresh water away from foot traffic' },
      { id: 't2', label: 'Keep introductions calm and seated with children (let the dog approach)' },
      { id: 't3', label: 'Establish steady morning, after-school, and evening toilet breaks' },
    ],
  },
  {
    phase: 'First 3 Weeks — Routine',
    items: [
      { id: 't4', label: 'Register dog with Auckland Council or Hamilton City Council' },
      { id: 't5', label: 'Update microchip contact details on the NZ Companion Animal Register' },
      { id: 't6', label: 'Book a welcoming local vet wellness & dental check' },
    ],
  },
  {
    phase: 'First 3 Months — Bonding',
    items: [
      { id: 't7', label: 'Join a force-free manners class in Pukekohe, South Auckland, or Waikato' },
      { id: 't8', label: 'Build calm solo independence gradually from 30 minutes to 4 hours' },
      { id: 't9', label: 'Visit a quiet fenced local reserve during off-peak hours' },
    ],
  },
];

export interface LocalService {
  cat: 'Vet' | 'Park' | 'Training' | 'Groomer';
  name: string;
  area: string;
  info: string;
}

export const LOCAL_SERVICES: LocalService[] = [
  {
    cat: 'Vet',
    name: 'Franklin Vets Pukekohe',
    area: 'Pukekohe',
    info: 'Full small-animal clinic offering puppy wellness checks, microchipping, and vaccinations.',
  },
  {
    cat: 'Vet',
    name: 'VetCare Karaka',
    area: 'Karaka',
    info: 'Family-oriented veterinary clinic minutes from the Southern Motorway.',
  },
  {
    cat: 'Park',
    name: 'Samuel Miller Reserve',
    area: 'Pukekohe',
    info: 'Open grassy reserve ideal for calm on-lead family training walks.',
  },
  {
    cat: 'Park',
    name: 'Ray Fausett Reserve',
    area: 'Papakura',
    info: 'Popular fenced exercise reserve for safe off-lead recall practice.',
  },
  {
    cat: 'Training',
    name: 'Positive Paws Franklin',
    area: 'Pukekohe',
    info: 'Reward-based family manners classes welcoming children alongside parents.',
  },
  {
    cat: 'Groomer',
    name: 'Shaggy to Chic Grooming',
    area: 'Pukekohe',
    info: 'Gentle low-stress appointments tailored for Cavoodles, Bichons, and Schnauzers.',
  },
];

export interface SpcaCentreContact {
  name: string;
  region: DogRegion;
  email: string;
  phone: string;
  address: string;
}

export const SPCA_CENTRE_DIRECTORY: Record<DogRegion, SpcaCentreContact> = {
  'South Auckland / Franklin': {
    name: 'SPCA Auckland (Māngere)',
    region: 'South Auckland / Franklin',
    email: 'auckland.info@spca.nz',
    phone: '09 256 7300',
    address: '50 Westney Road, Māngere, Auckland 2022',
  },
  Auckland: {
    name: 'SPCA Auckland (Māngere)',
    region: 'Auckland',
    email: 'auckland.info@spca.nz',
    phone: '09 256 7300',
    address: '50 Westney Road, Māngere, Auckland 2022',
  },
  Hamilton: {
    name: 'SPCA Waikato (Hamilton)',
    region: 'Hamilton',
    email: 'hamilton.info@spca.nz',
    phone: '07 847 4868',
    address: '219 Ellis Street, Frankton, Hamilton 3204',
  },
  'Bay of Plenty / Tauranga': {
    name: 'SPCA Tauranga (Greerton)',
    region: 'Bay of Plenty / Tauranga',
    email: 'tauranga.help@spca.nz',
    phone: '07 578 0245',
    address: '43 Alverstoke Road, Greerton, Tauranga 3112',
  },
  'Northland / Whangārei': {
    name: 'SPCA Whangārei',
    region: 'Northland / Whangārei',
    email: 'whangarei.reception@spca.nz',
    phone: '09 438 9161',
    address: '128 Kamo Road, Kensington, Whangārei 0112',
  },
  'Wellington / Lower North Island': {
    name: 'SPCA Wellington (Newtown)',
    region: 'Wellington / Lower North Island',
    email: 'wellington.info@spca.nz',
    phone: '04 389 8044',
    address: '140 Alexandra Road, Newtown, Wellington 6021',
  },
  'Christchurch / South Island': {
    name: 'SPCA Christchurch (Hornby)',
    region: 'Christchurch / South Island',
    email: 'christchurch.info@spca.nz',
    phone: '03 349 7057',
    address: '14 Wilmers Road, Hornby, Christchurch 8025',
  },
};

export interface ResolvedSpcaRecipient {
  centreName: string;
  email: string;
  phone: string;
  address: string;
  isDirectSpcaMatch: boolean;
}

export function resolveSpcaRecipient(
  shelterName: string,
  region: DogRegion
): ResolvedSpcaRecipient {
  const normalized = shelterName.toLowerCase();
  const isDirectSpcaMatch = normalized.includes('spca');

  if (normalized.includes('auckland') && isDirectSpcaMatch) {
    const c = SPCA_CENTRE_DIRECTORY.Auckland;
    return { centreName: c.name, email: c.email, phone: c.phone, address: c.address, isDirectSpcaMatch: true };
  }
  if ((normalized.includes('waikato') || normalized.includes('hamilton')) && isDirectSpcaMatch) {
    const c = SPCA_CENTRE_DIRECTORY.Hamilton;
    return { centreName: c.name, email: c.email, phone: c.phone, address: c.address, isDirectSpcaMatch: true };
  }
  if (normalized.includes('tauranga') && isDirectSpcaMatch) {
    const c = SPCA_CENTRE_DIRECTORY['Bay of Plenty / Tauranga'];
    return { centreName: c.name, email: c.email, phone: c.phone, address: c.address, isDirectSpcaMatch: true };
  }
  if ((normalized.includes('whangārei') || normalized.includes('whangarei')) && isDirectSpcaMatch) {
    const c = SPCA_CENTRE_DIRECTORY['Northland / Whangārei'];
    return { centreName: c.name, email: c.email, phone: c.phone, address: c.address, isDirectSpcaMatch: true };
  }
  if (normalized.includes('wellington') && isDirectSpcaMatch) {
    const c = SPCA_CENTRE_DIRECTORY['Wellington / Lower North Island'];
    return { centreName: c.name, email: c.email, phone: c.phone, address: c.address, isDirectSpcaMatch: true };
  }
  if ((normalized.includes('christchurch') || normalized.includes('canterbury')) && isDirectSpcaMatch) {
    const c = SPCA_CENTRE_DIRECTORY['Christchurch / South Island'];
    return { centreName: c.name, email: c.email, phone: c.phone, address: c.address, isDirectSpcaMatch: true };
  }

  const regional = SPCA_CENTRE_DIRECTORY[region];
  if (regional) {
    return {
      centreName: regional.name,
      email: regional.email,
      phone: regional.phone,
      address: regional.address,
      isDirectSpcaMatch,
    };
  }

  return {
    centreName: 'SPCA New Zealand (National)',
    email: 'info@spca.nz',
    phone: '09 256 7300',
    address: '50 Westney Road, Māngere, Auckland 2022',
    isDirectSpcaMatch: false,
  };
}

export const SHELTERS = [
  {
    name: 'SPCA Auckland (Māngere)',
    region: 'South Auckland / Franklin',
    phone: '09 256 7300',
    email: 'auckland.info@spca.nz',
    address: '50 Westney Road, Māngere, Auckland 2022',
    summary: 'All dogs are desexed, microchipped, vaccinated, and behaviour-assessed.',
    url: 'https://www.spca.nz/adopt/search?species=dog&centre=auckland',
  },
  {
    name: 'SPCA Waikato (Hamilton)',
    region: 'Hamilton',
    phone: '07 847 4868',
    email: 'hamilton.info@spca.nz',
    address: '219 Ellis Street, Frankton, Hamilton 3204',
    summary: 'Regularly lists small-to-medium family companion mixes across Waikato.',
    url: 'https://www.spca.nz/adopt/search?species=dog&centre=waikato',
  },
  {
    name: 'SPCA Tauranga (Greerton)',
    region: 'Bay of Plenty / Tauranga',
    phone: '07 578 0245',
    email: 'tauranga.help@spca.nz',
    address: '43 Alverstoke Road, Greerton, Tauranga 3112',
    summary: 'Popular weekend road-trip option ~2h 15m from Pukekohe with small coastal rescues.',
    url: 'https://www.spca.nz/adopt/search?species=dog&centre=tauranga',
  },
  {
    name: 'SPCA Whangārei',
    region: 'Northland / Whangārei',
    phone: '09 438 9161',
    email: 'whangarei.reception@spca.nz',
    address: '128 Kamo Road, Kensington, Whangārei 0112',
    summary: 'Friendly small terrier, dachshund, and poodle mixes across Northland.',
    url: 'https://www.spca.nz/adopt/search?species=dog&centre=whangarei',
  },
  {
    name: 'SPCA Wellington (Newtown)',
    region: 'Wellington / Lower North Island',
    phone: '04 389 8044',
    email: 'wellington.info@spca.nz',
    address: '140 Alexandra Road, Newtown, Wellington 6021',
    summary: 'Adoptable small dogs further south; many rescues coordinate NZ pet flights.',
    url: 'https://www.spca.nz/adopt/search?species=dog&centre=wellington',
  },
  {
    name: 'Canterbury Small Dog Rescue',
    region: 'Christchurch / South Island',
    phone: '03 349 7057',
    email: 'christchurch.info@spca.nz',
    address: '640 Halswell Junction Road, Hornby, Christchurch 8042',
    summary: 'Small companion rescues ready for Air NZ pet transfer north to Auckland.',
    url: 'https://www.spca.nz/adopt/search?species=dog&centre=christchurch',
  },
  {
    name: 'Trade Me Dogs (NZ-Wide)',
    region: 'Nationwide',
    phone: 'Online Portal',
    email: 'info@spca.nz',
    address: 'Verified NZ Rescue & Rehome Listings',
    summary: 'Private rehomes and registered rescues — run listings through our Red-Flag Checker first.',
    url: 'https://www.trademe.co.nz/a/marketplace/pets-animals/dogs',
  },
];

export const KID_CHORES = [
  { id: 'kc1', label: 'Refill the fresh water bowl every morning' },
  { id: 'kc2', label: 'Gentle 5-minute coat brush after school' },
  { id: 'kc3', label: 'Tidy squeaky toys back into the basket' },
  { id: 'kc4', label: 'Practice "Sit" and "Wait" with a lamb treat' },
  { id: 'kc5', label: 'Check cozy bed blanket is smooth and ready' },
];
