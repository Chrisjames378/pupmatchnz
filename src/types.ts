export type OriginSuburb =
  | 'Pukekohe'
  | 'Papakura / South Auckland'
  | 'Auckland Central'
  | 'Hamilton';

export type DogRegion =
  | 'South Auckland / Franklin'
  | 'Auckland'
  | 'Hamilton'
  | 'Bay of Plenty / Tauranga'
  | 'Northland / Whangārei'
  | 'Wellington / Lower North Island'
  | 'Christchurch / South Island';

export type DogSize = 'Small' | 'Medium';

export type DogStatus = 'Watching' | 'Inquiry Sent' | 'Meet & Greet' | 'Adopted';

export interface Dog {
  id: string;
  name: string;
  breed: string;
  region: DogRegion;
  size: DogSize;
  age: string;
  feeNum: number;
  shelterName: string;
  shelterAddress: string;
  phone: string;
  photoUrl?: string;
  url?: string;
  kids: boolean;
  lowShed: boolean;
  soloOk: boolean;
  energy: 'Low-Medium' | 'Medium';
  bio: string;
}

export interface AdoptionApplication {
  id: string;
  dogId: string;
  dogName: string;
  dogBreed: string;
  shelterName: string;
  shelterPhone: string;
  shelterAddress: string;
  region: DogRegion;
  mode: 'online' | 'offline';
  applicantName: string;
  email: string;
  phone: string;
  homeAddress: string;
  originSuburb: OriginSuburb;
  kidsAges: string;
  fencingType: string;
  soloHours: string;
  handoverMethod: 'drive_to_shelter' | 'meet_halfway' | 'pet_flight_courier';
  notes: string;
  createdAt: string;
}

export interface ProductVariant {
  id: string;
  label: string;
  priceNzd: number;
  stock: number;
}

export type ProductCategory =
  | 'Starter Bundles'
  | 'Harnesses & Leads'
  | 'Beds & Crates'
  | 'Grooming & Care'
  | 'Treats & Toys';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  subtitle: string;
  description: string;
  materials: string;
  sizingNote: string;
  imageUrl: string;
  badge?: string;
  featured?: boolean;
  variants: ProductVariant[];
}

export interface CartItem {
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string;
  priceNzd: number;
  quantity: number;
  imageUrl: string;
}

export type DeliveryMethod = 'nz_courier' | 'pukekohe_pickup';
export type PaymentMethod = 'card' | 'bank_transfer' | 'pickup_cash';
export type OrderStatus = 'Confirmed' | 'Packing' | 'Dispatched' | 'Delivered';

export interface OrderItem {
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string;
  unitPriceNzd: number;
  quantity: number;
  lineTotalNzd: number;
}

export interface Order {
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    suburb: string;
    postcode: string;
  };
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  promoCode?: string;
  shelterMealDonation: boolean;
  items: OrderItem[];
  subtotalNzd: number;
  discountNzd: number;
  shippingNzd: number;
  donationNzd: number;
  totalNzd: number;
}

export interface KidVote {
  fluff: number;
  cuddle: number;
  energy: number;
  note: string;
}

export interface QuizState {
  energy: 'Low-Medium' | 'Medium' | 'Any';
  lowShed: boolean;
  size: 'Small' | 'Medium' | 'All';
}

export interface WorkspaceState {
  origin: OriginSuburb;
  favorites: string[];
  statuses: Record<string, DogStatus>;
  notes: Record<string, string>;
  onboarding: Record<string, boolean>;
  quiz: QuizState | null;
  botLogs: string[];
  kidVotes: Record<string, KidVote>;
  kidNames: string[];
  kidChores: Record<string, boolean>;
}

export interface RedFlagResult {
  riskLevel: 'Low' | 'Moderate' | 'Elevated';
  flags: string[];
  questions: string[];
}
