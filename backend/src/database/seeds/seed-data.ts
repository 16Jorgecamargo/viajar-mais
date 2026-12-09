import categoriesJson from './data/categories.json';
import destinationsJson from './data/destinations.json';
import experiencesJson from './data/experiences.json';
import readingsJson from './data/readings.json';
import regionsJson from './data/regions.json';
import rewardsJson from './data/rewards.json';
import seasonsJson from './data/seasons.json';
import staysJson from './data/stays.json';

export interface RegionData {
  code: string;
  name: string;
  description: string;
  outlinePath: string;
  color: string;
  sortOrder: number;
  municipalities: { name: string; mapX: number; mapY: number }[];
}

export interface DestinationData {
  slug: string;
  name: string;
  city: string;
  region: string;
  spot: number[] | null;
  coverImage: string;
  alt: string;
  categories: string[];
  stayTypes: string[];
  summary: string;
}

export interface StayData {
  id: string;
  type: string;
  name: string;
  destination: string;
  image: string;
  alt: string;
  amenities: string[];
  refundDays: number;
  rooms: { name: string; capacity: number; price: number }[];
}

export interface ExperienceData {
  id: string;
  name: string;
  image: string;
  alt: string;
  text: string;
  destinations: string[];
  category: string;
  price: number;
  hours: number;
  capacity: number;
  sessions: string[];
}

export interface SeasonData {
  id: string;
  label: string;
  months: string;
  text: string;
  ideas: string[];
  destinations: string[];
}

export interface ReadingData {
  title: string;
  image: string;
  alt: string;
  lead: string;
  paragraphs: string[];
  destination: string;
}

export interface LabeledData {
  id: string;
  label: string;
  icon: string;
}

export const regionsData = regionsJson as RegionData[];
export const destinationsData = destinationsJson as DestinationData[];
export const staysData = staysJson as StayData[];
export const experiencesData = experiencesJson as ExperienceData[];
export const seasonsData = seasonsJson as SeasonData[];
export const readingsData = readingsJson as ReadingData[];
export const rewardsData = rewardsJson as { points: number; title: string; text: string }[];
export const categoriesData = categoriesJson as { destination: LabeledData[]; accommodation: LabeledData[] };

export const destinationCategorySlugs: Record<string, string> = {
  waterfalls: 'cachoeiras',
  nature: 'natureza',
  culture: 'cultura',
  food: 'gastronomia',
  adventure: 'aventura',
  tours: 'passeios',
};

export const accommodationCategorySlugs: Record<string, string> = {
  hotel: 'hotel',
  inn: 'pousada',
  chalet: 'chale',
  resort: 'resort',
  home: 'casa-de-temporada',
};
