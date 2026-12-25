export type RegionCode = 'GLOBAL' | 'AT' | 'US' | 'UK' | 'JP';

export type ProductCategory =
  | 'Core Energy'
  | 'Sugarfree & Zero'
  | 'Red Bull Editions'
  | 'Seasonal Editions'
  | 'Organics';

export interface NutritionFacts {
  servingLabel: string;
  energyKcal: string;
  energyKj: string;
  totalFat: string;
  carbohydrates: string;
  sugars: string;
  protein: string;
  sodium: string;
  caffeine: string;
  taurine: string;
  vitamins: string[];
}

export interface RegionalStatus {
  available: boolean;
  note: string;
}

export interface SizeOption {
  label: string;
  priceInr: number;
  modelUrl: string;
}

export interface RedBullProduct {
  id: string;
  name: string;
  shortName: string;
  category: ProductCategory;
  flavour: string;
  tagline: string;
  description: string;
  ingredients: string[];
  nutrition: NutritionFacts;
  sizes: string[];
  sizeOptions: SizeOption[];
  defaultSize: string;
  modelUrl: string;
  textureUrl: string;
  primaryColor: string;
  glowColor: string;
  secondaryGlow: string;
  accentTextColor: string;
  pullTabColor: string;
  inCollectionPhoto?: boolean;
  isSugarFree?: boolean;
  isNonEnergy?: boolean;
  sourceAssetNotice?: string;
  regions: Record<RegionCode, RegionalStatus>;
  highlights: string[];
}

export interface HistoryMilestone {
  id: string;
  chapterCode: string;
  year: string;
  eraTag: string;
  title: string;
  headline: string;
  summary: string;
  archivalDetail: string;
  location: string;
  image: string;
  imageCredit: string;
  verifiedFactBadge: string;
  pullQuote?: string;
}

export interface CultureExperience {
  id: string;
  era: string;
  pillar: string;
  title: string;
  subtitle: string;
  dateRange: string;
  location: string;
  editorialLead: string;
  interestingFact: string;
  relatedStories: string[];
  stats: { label: string; value: string }[];
  image: string;
  imageCredit: string;
  accentColor: string;
}
