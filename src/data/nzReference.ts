import type { DogRegion, OriginSuburb } from '../types';

export const DRIVE_TIMES: Record<OriginSuburb, Record<DogRegion, number>> = {
  Pukekohe: {
    'South Auckland / Franklin': 20,
    Auckland: 45,
    Hamilton: 65,
  },
  'Papakura / South Auckland': {
    'South Auckland / Franklin': 15,
    Auckland: 32,
    Hamilton: 80,
  },
  'Auckland Central': {
    'South Auckland / Franklin': 40,
    Auckland: 18,
    Hamilton: 100,
  },
  Hamilton: {
    'South Auckland / Franklin': 65,
    Auckland: 95,
    Hamilton: 12,
  },
};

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

export const SHELTERS = [
  {
    name: 'SPCA Auckland (Māngere)',
    region: 'South Auckland / Franklin',
    summary: 'All dogs are desexed, microchipped, vaccinated, and behaviour-assessed.',
    url: 'https://www.spca.nz/adopt/search?species=dog&centre=auckland',
  },
  {
    name: 'SPCA Waikato (Hamilton)',
    region: 'Hamilton',
    summary: 'Regularly lists small-to-medium family companion mixes across Waikato.',
    url: 'https://www.spca.nz/adopt/search?species=dog&centre=waikato',
  },
  {
    name: 'Trade Me Dogs (AKL & Waikato)',
    region: 'Auckland & Waikato',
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
