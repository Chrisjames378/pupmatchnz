import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

interface ProductVariant {
  id: string;
  label: string;
  priceNzd: number;
  stock: number;
}

interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  subtitle: string;
  description: string;
  materials: string;
  sizingNote: string;
  imageUrl: string;
  badge?: string;
  featured?: boolean;
  variants: ProductVariant[];
}

interface Dog {
  id: string;
  name: string;
  breed: string;
  region:
    | 'South Auckland / Franklin'
    | 'Auckland'
    | 'Hamilton'
    | 'Bay of Plenty / Tauranga'
    | 'Northland / Whangārei'
    | 'Wellington / Lower North Island'
    | 'Christchurch / South Island';
  size: 'Small' | 'Medium';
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

interface AdoptionApplication {
  id: string;
  dogId: string;
  dogName: string;
  dogBreed: string;
  shelterName: string;
  shelterPhone: string;
  shelterAddress: string;
  region: Dog['region'];
  mode: 'online' | 'offline';
  applicantName: string;
  email: string;
  phone: string;
  homeAddress: string;
  originSuburb: WorkspaceState['origin'];
  kidsAges: string;
  fencingType: string;
  soloHours: string;
  handoverMethod: 'drive_to_shelter' | 'meet_halfway' | 'pet_flight_courier';
  notes: string;
  createdAt: string;
}

interface OrderItem {
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string;
  unitPriceNzd: number;
  quantity: number;
  lineTotalNzd: number;
}

interface Order {
  orderNumber: string;
  createdAt: string;
  status: 'Confirmed' | 'Packing' | 'Dispatched' | 'Delivered';
  customer: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    suburb: string;
    postcode: string;
  };
  deliveryMethod: 'nz_courier' | 'pukekohe_pickup';
  paymentMethod: 'card' | 'bank_transfer' | 'pickup_cash';
  promoCode?: string;
  shelterMealDonation: boolean;
  items: OrderItem[];
  subtotalNzd: number;
  discountNzd: number;
  shippingNzd: number;
  donationNzd: number;
  totalNzd: number;
}

interface WorkspaceState {
  origin: 'Pukekohe' | 'Papakura / South Auckland' | 'Auckland Central' | 'Hamilton';
  favorites: string[];
  statuses: Record<string, string>;
  notes: Record<string, string>;
  onboarding: Record<string, boolean>;
  quiz: { energy: string; lowShed: boolean; size: string } | null;
  botLogs: string[];
  kidVotes: Record<string, { fluff: number; cuddle: number; energy: number; note: string }>;
  kidNames: string[];
  kidChores: Record<string, boolean>;
}

interface StoreData {
  products: Product[];
  dogs: Dog[];
  orders: Order[];
  applications: AdoptionApplication[];
  workspace: WorkspaceState;
  nextOrderSeq: number;
}

const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'p_starter',
    sku: 'PM-STR-01',
    name: 'First-Week Adoption Starter Bundle',
    category: 'Starter Bundles',
    subtitle: 'Quilted travel mat, rope lead, twin steel bowls & treat pouch',
    description:
      'Designed specifically for day-one adoption pickup across Auckland and Waikato. Gives your rescue pup a calm scent-anchored mat, secure brass-clip walking lead, non-slip stainless bowls, and a pocket treat pouch for gentle bonding.',
    materials: 'Heavyweight 14oz organic cotton canvas, solid brass snaps, 304 stainless steel.',
    sizingNote: 'Small (<10 kg) includes 65x50 cm mat · Medium (10–20 kg) includes 85x65 cm mat.',
    imageUrl: '/src/assets/images/product_starter_bundle_1797488484383.jpg',
    badge: 'Most Popular',
    featured: true,
    variants: [
      { id: 'v_starter_sm', label: 'Small (<10kg)', priceNzd: 149, stock: 14 },
      { id: 'v_starter_md', label: 'Medium (10–20kg)', priceNzd: 179, stock: 9 },
    ],
  },
  {
    id: 'p_harness',
    sku: 'PM-HRN-02',
    name: 'Pounamu Padded Harness & Braided Lead',
    category: 'Harnesses & Leads',
    subtitle: 'No-pull Y-front chest support with solid brass hardware',
    description:
      'Ergonomic Y-shaped chest strap keeps pressure off delicate tracheas on neighbourhood walks. Softly padded cotton webbing prevents rubbing under the arms, paired with a matching 1.5m braided lead.',
    materials: 'Brushed cotton canvas, breathable air-mesh lining, solid cast brass D-rings.',
    sizingNote: 'Small fits chest 38–52 cm · Medium fits chest 50–68 cm.',
    imageUrl: '/src/assets/images/product_leather_harness_1797488484264.jpg',
    badge: 'In Stock',
    featured: true,
    variants: [
      { id: 'v_hrn_sm', label: 'Small · Forest Teal', priceNzd: 89, stock: 18 },
      { id: 'v_hrn_md', label: 'Medium · Forest Teal', priceNzd: 99, stock: 12 },
    ],
  },
  {
    id: 'p_bed',
    sku: 'PM-BED-03',
    name: 'Oatmeal Bouclé Orthopedic Bolster Bed',
    category: 'Beds & Crates',
    subtitle: 'Memory-foam core with machine-washable NZ wool-blend cover',
    description:
      'Helps newly adopted dogs decompress faster with supportive raised bolsters for chin resting. The hidden waterproof inner liner protects the dual-density orthopedic foam from rainy-day paws.',
    materials: 'Recycled bouclé outer cover, CertiPUR orthopedic foam base, non-slip canvas bottom.',
    sizingNote: 'Small 70x55 cm · Medium 90x70 cm. Zip-off outer cover washes cold.',
    imageUrl: '/src/assets/images/product_orthopedic_bed_1797488484486.jpg',
    badge: 'Family Pick',
    featured: true,
    variants: [
      { id: 'v_bed_sm', label: 'Small (70×55cm)', priceNzd: 165, stock: 8 },
      { id: 'v_bed_md', label: 'Medium (90×70cm)', priceNzd: 205, stock: 6 },
    ],
  },
  {
    id: 'p_groom',
    sku: 'PM-GRM-04',
    name: 'Low-Shed Coat Care & Oat Wash Set',
    category: 'Grooming & Care',
    subtitle: 'Beechwood pin brush, detangling comb & NZ colloidal oat shampoo',
    description:
      'Curated for Cavoodles, Bichons, Schnauzers, and wavy coats. Rounded stainless tips glide gently without scratching sensitive skin—easy enough for kids to help with evening brushing.',
    materials: 'FSC beechwood handles, rounded stainless teeth, 473ml pH-balanced oat & aloe wash.',
    sizingNote: 'One universal size suitable for small and medium curly or double coats.',
    imageUrl: '/src/assets/images/product_grooming_kit_1797488486103.jpg',
    badge: 'Low-Shed Care',
    featured: false,
    variants: [
      { id: 'v_grm_full', label: 'Complete 3-Piece Set', priceNzd: 78, stock: 22 },
      { id: 'v_grm_refill', label: 'Oat Shampoo 473ml Only', priceNzd: 34, stock: 30 },
    ],
  },
  {
    id: 'p_treats',
    sku: 'PM-TRT-05',
    name: 'Canterbury Freeze-Dried Lamb & Rope Pack',
    category: 'Treats & Toys',
    subtitle: 'Single-protein training bites in ceramic jar + organic cotton tug',
    description:
      'High-value bite-sized rewards made from 100% grass-fed Canterbury lamb liver and heart—perfect for calm meet-and-greets and manners training without tummy upset.',
    materials: '100% NZ grass-fed lamb (150g), glazed stoneware jar with cork lid, braided organic cotton.',
    sizingNote: 'Single-ingredient grain-free treats; suitable for puppies 12+ weeks and adults.',
    imageUrl: '/src/assets/images/product_treats_toys_1797488488507.jpg',
    badge: 'NZ Made',
    featured: false,
    variants: [
      { id: 'v_trt_combo', label: 'Jar + Rope Tug Pack', priceNzd: 54, stock: 25 },
      { id: 'v_trt_pouch', label: 'Refill 200g Lamb Pouch', priceNzd: 29, stock: 40 },
    ],
  },
  {
    id: 'p_car_kit',
    sku: 'PM-TRV-06',
    name: 'Weekend Shelter Pickup Travel Kit',
    category: 'Starter Bundles',
    subtitle: 'Quilted boot/seat liner, seatbelt tether & collapsible water bowl',
    description:
      'Built for the drive home from Māngere, Auckland Central, or Hamilton to Pukekohe. Clips safely to your harness and keeps car upholstery clean after park stops.',
    materials: 'Water-resistant waxed cotton mat, aircraft-grade carabiner tether, food-grade silicone bowl.',
    sizingNote: 'Adjustable tether 45–75 cm fits all standard NZ rear seatbelts.',
    imageUrl: '/src/assets/images/product_starter_bundle_1797488484383.jpg',
    badge: 'Ready to Ship',
    featured: false,
    variants: [
      { id: 'v_car_std', label: 'Universal Rear-Seat Fit', priceNzd: 112, stock: 11 },
    ],
  },
];

const DEFAULT_DOGS: Dog[] = [
  {
    id: 'd1',
    name: 'Pippa',
    breed: 'Cavoodle Mix',
    region: 'South Auckland / Franklin',
    size: 'Small',
    age: '2 yrs',
    feeNum: 450,
    shelterName: 'SPCA Auckland (Māngere)',
    shelterAddress: '50 Westney Road, Māngere, Auckland 2022',
    phone: '09 256 7300',
    kids: true,
    lowShed: true,
    soloOk: true,
    energy: 'Low-Medium',
    bio: 'Sweet, velcro companion who loves gentle cuddles and short Franklin park walks.',
  },
  {
    id: 'd2',
    name: 'Biscuit',
    breed: 'Bichon x Shih Tzu',
    region: 'Auckland',
    size: 'Small',
    age: '3 yrs',
    feeNum: 420,
    shelterName: 'Auckland Rescue Network',
    shelterAddress: '148 Great South Road, Epsom, Auckland 1051',
    phone: '09 555 0142',
    kids: true,
    lowShed: true,
    soloOk: true,
    energy: 'Low-Medium',
    bio: 'Calm indoor buddy, toilet-trained, great on lead and adores kids brushing him.',
  },
  {
    id: 'd3',
    name: 'Milo',
    breed: 'Mini Schnauzer Mix',
    region: 'Hamilton',
    size: 'Small',
    age: '1.5 yrs',
    feeNum: 400,
    shelterName: 'SPCA Waikato (Hamilton)',
    shelterAddress: '219 Ellis Street, Frankton, Hamilton 3204',
    phone: '07 847 4868',
    kids: true,
    lowShed: true,
    soloOk: true,
    energy: 'Medium',
    bio: 'Cheerful, clever pup who learns tricks fast and loves family backyard fetch.',
  },
  {
    id: 'd4',
    name: 'Clover',
    breed: 'Cocker Spaniel Mix',
    region: 'South Auckland / Franklin',
    size: 'Medium',
    age: '2 yrs',
    feeNum: 380,
    shelterName: 'Franklin Foster Care',
    shelterAddress: '78 Manukau Road, Pukekohe 2120',
    phone: '09 238 0199',
    kids: true,
    lowShed: false,
    soloOk: true,
    energy: 'Medium',
    bio: 'Affectionate, soft-natured family girl who greets everyone with a wagging tail.',
  },
  {
    id: 'd5',
    name: 'Teddy',
    breed: 'Maltese x Poodle',
    region: 'Hamilton',
    size: 'Small',
    age: '4 yrs',
    feeNum: 390,
    shelterName: 'Waikato Small Dog Rescue',
    shelterAddress: '34 Grey Street, Hamilton East, Hamilton 3216',
    phone: '07 855 0120',
    kids: true,
    lowShed: true,
    soloOk: true,
    energy: 'Low-Medium',
    bio: 'Super gentle companion vibe, loves naps on the couch and quiet car rides.',
  },
  {
    id: 'd6',
    name: 'Finn',
    breed: 'Beagle x Jack Russell',
    region: 'Auckland',
    size: 'Medium',
    age: '1 yr',
    feeNum: 350,
    shelterName: 'SPCA Auckland (Māngere)',
    shelterAddress: '50 Westney Road, Māngere, Auckland 2022',
    phone: '09 256 7300',
    kids: true,
    lowShed: false,
    soloOk: false,
    energy: 'Medium',
    bio: 'Playful adventure buddy best suited for an active family with a securely fenced yard.',
  },
  {
    id: 'd7',
    name: 'Poppy',
    breed: 'Toy Poodle x Shih Tzu',
    region: 'Bay of Plenty / Tauranga',
    size: 'Small',
    age: '2 yrs',
    feeNum: 410,
    shelterName: 'SPCA Tauranga (Greerton)',
    shelterAddress: '43 Alverstoke Road, Greerton, Tauranga 3112',
    phone: '07 578 0245',
    photoUrl: '/src/assets/images/dog_poppy_poodle_1797499739907.jpg',
    kids: true,
    lowShed: true,
    soloOk: true,
    energy: 'Low-Medium',
    bio: 'Gentle 6kg lap companion who travels calmly in the car and loves beach boardwalk strolls.',
  },
  {
    id: 'd8',
    name: 'Nugget',
    breed: 'Mini Dachshund x Jack Russell',
    region: 'Northland / Whangārei',
    size: 'Small',
    age: '3 yrs',
    feeNum: 360,
    shelterName: 'Northland Rescue Collective',
    shelterAddress: '41 Kamo Road, Kensington, Whangārei 0112',
    phone: '09 438 9161',
    photoUrl: '/src/assets/images/dog_nugget_dachshund_1797499740177.jpg',
    kids: true,
    lowShed: false,
    soloOk: true,
    energy: 'Medium',
    bio: 'Affectionate 7.5kg pocket rocket, crate-trained, polite with gentle kids and great on lead.',
  },
  {
    id: 'd9',
    name: 'Winnie',
    breed: 'Cavalier King Charles Mix',
    region: 'Bay of Plenty / Tauranga',
    size: 'Small',
    age: '4 yrs',
    feeNum: 430,
    shelterName: 'Bay of Plenty Small Breed Trust',
    shelterAddress: '112 Cameron Road, Tauranga South 3112',
    phone: '07 544 1280',
    photoUrl: '/src/assets/images/dog_winnie_cavalier_1797499740577.jpg',
    kids: true,
    lowShed: false,
    soloOk: true,
    energy: 'Low-Medium',
    bio: 'Soft-natured 8kg family sweetheart who settles quietly during school hours.',
  },
  {
    id: 'd10',
    name: 'Louie',
    breed: 'Bichon x Maltese',
    region: 'Wellington / Lower North Island',
    size: 'Small',
    age: '2.5 yrs',
    feeNum: 395,
    shelterName: 'SPCA Wellington (Newtown)',
    shelterAddress: '140 Alexandra Road, Newtown, Wellington 6021',
    phone: '04 389 8044',
    photoUrl: '/src/assets/images/dog_louie_bichon_1797499740590.jpg',
    kids: true,
    lowShed: true,
    soloOk: true,
    energy: 'Low-Medium',
    bio: 'Cloud-soft 6.5kg low-shed buddy; shelter assists with weekend road pickup or NZ pet flight.',
  },
  {
    id: 'd11',
    name: 'Maple',
    breed: 'Cavapoo / Toy Poodle Mix',
    region: 'Northland / Whangārei',
    size: 'Small',
    age: '1.5 yrs',
    feeNum: 440,
    shelterName: 'SPCA Whangārei',
    shelterAddress: '128 Kamo Road, Kensington, Whangārei 0112',
    phone: '09 438 9161',
    photoUrl: '/src/assets/images/dog_maple_cavapoo_1797499739911.jpg',
    kids: true,
    lowShed: true,
    soloOk: false,
    energy: 'Medium',
    bio: 'Playful, curly-coated 7kg sweetheart eager for gentle tricks and family weekend road trips.',
  },
  {
    id: 'd12',
    name: 'Ziggy',
    breed: 'Mini Schnauzer x Griffon',
    region: 'Christchurch / South Island',
    size: 'Small',
    age: '3 yrs',
    feeNum: 380,
    shelterName: 'Canterbury Small Dog Rescue',
    shelterAddress: '640 Halswell Junction Road, Hornby, Christchurch 8042',
    phone: '03 349 7057',
    photoUrl: '/src/assets/images/dog_ziggy_schnauzer_1797499741353.jpg',
    kids: true,
    lowShed: true,
    soloOk: true,
    energy: 'Low-Medium',
    bio: 'Confident, airline-crate ready 8.5kg little companion eligible for Auckland Air NZ pet transfer.',
  },
];

const DEFAULT_ORDERS: Order[] = [
  {
    orderNumber: 'PM-1041',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    status: 'Dispatched',
    customer: {
      fullName: 'Aroha Patel',
      email: 'aroha@example.nz',
      phone: '021 555 0194',
      address: '42 King Street',
      suburb: 'Pukekohe',
      postcode: '2120',
    },
    deliveryMethod: 'nz_courier',
    paymentMethod: 'card',
    promoCode: 'PUPMATCH10',
    shelterMealDonation: true,
    items: [
      {
        productId: 'p_starter',
        variantId: 'v_starter_sm',
        name: 'First-Week Adoption Starter Bundle',
        variantLabel: 'Small (<10kg)',
        unitPriceNzd: 149,
        quantity: 1,
        lineTotalNzd: 149,
      },
    ],
    subtotalNzd: 149,
    discountNzd: 15,
    shippingNzd: 0,
    donationNzd: 25,
    totalNzd: 159,
  },
];

const DEFAULT_WORKSPACE: WorkspaceState = {
  origin: 'Pukekohe',
  favorites: ['d1', 'd3'],
  statuses: { d1: 'Watching', d3: 'Watching' },
  notes: {},
  onboarding: {},
  quiz: null,
  botLogs: [],
  kidVotes: {},
  kidNames: ['Mochi', 'Poppy', 'Biscuit', 'Luna'],
  kidChores: {},
};

function createInitialStore(): StoreData {
  return {
    products: structuredClone(DEFAULT_PRODUCTS),
    dogs: structuredClone(DEFAULT_DOGS),
    orders: structuredClone(DEFAULT_ORDERS),
    applications: [],
    workspace: structuredClone(DEFAULT_WORKSPACE),
    nextOrderSeq: 1042,
  };
}

function loadStore(): StoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      const base = createInitialStore();
      const defaultMap = new Map(base.dogs.map((d) => [d.id, d]));
      const rawDogs = Array.isArray(parsed.dogs) && parsed.dogs.length ? parsed.dogs : base.dogs;
      const existingDogs: Dog[] = rawDogs.map((d) => {
        const ref = defaultMap.get(d.id);
        return {
          ...d,
          shelterAddress: d.shelterAddress || ref?.shelterAddress || `${d.region}, New Zealand`,
          phone: d.phone || ref?.phone || 'See listing',
          photoUrl: d.photoUrl || ref?.photoUrl,
        };
      });
      const existingIds = new Set(existingDogs.map((d) => d.id));
      const mergedDogs = [
        ...existingDogs,
        ...base.dogs.filter((d) => !existingIds.has(d.id)),
      ];
      return {
        products: Array.isArray(parsed.products) && parsed.products.length ? parsed.products : base.products,
        dogs: mergedDogs,
        orders: Array.isArray(parsed.orders) ? parsed.orders : base.orders,
        applications: Array.isArray(parsed.applications) ? parsed.applications : [],
        workspace: parsed.workspace ? { ...base.workspace, ...parsed.workspace } : base.workspace,
        nextOrderSeq: typeof parsed.nextOrderSeq === 'number' ? parsed.nextOrderSeq : base.nextOrderSeq,
      };
    }
  } catch (err) {
    console.warn('Initializing fresh store:', err);
  }
  const fresh = createInitialStore();
  saveStore(fresh);
  return fresh;
}

function saveStore(data: StoreData): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.warn('Could not persist store to disk:', err);
  }
}

let store: StoreData = loadStore();

function cleanStr(val: unknown, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function isSafeHttpUrl(raw: string): boolean {
  if (!raw) return true;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'PupMatch NZ API' });
  });

  // ---------------- PRODUCTS ----------------
  app.get('/api/products', (_req, res) => {
    res.json({ products: store.products });
  });

  app.post('/api/products', (req, res) => {
    const body = req.body ?? {};
    const name = cleanStr(body.name, 80);
    const category = cleanStr(body.category, 40) || 'Starter Bundles';
    const subtitle = cleanStr(body.subtitle, 120) || 'Curated New Zealand pet essential';
    const description = cleanStr(body.description, 500) || subtitle;
    const priceNzd = Number(body.priceNzd);
    const stock = Number(body.stock);
    const variantLabel = cleanStr(body.variantLabel, 40) || 'Standard';

    if (!name || !Number.isFinite(priceNzd) || priceNzd <= 0 || !Number.isInteger(stock) || stock < 0) {
      res.status(400).json({ error: 'Provide a valid product name, positive NZD price, and integer stock.' });
      return;
    }

    const id = `p_${Date.now()}`;
    const newProduct: Product = {
      id,
      sku: `PM-CUS-${String(store.products.length + 1).padStart(2, '0')}`,
      name,
      category,
      subtitle,
      description,
      materials: cleanStr(body.materials, 180) || 'Natural cotton canvas and pet-safe finishes.',
      sizingNote: cleanStr(body.sizingNote, 180) || 'Sized for small and medium family dogs.',
      imageUrl: '/src/assets/images/product_starter_bundle_1797488484383.jpg',
      badge: 'New Arrival',
      featured: false,
      variants: [
        {
          id: `v_${Date.now()}`,
          label: variantLabel,
          priceNzd: Math.round(priceNzd),
          stock,
        },
      ],
    };

    store.products.unshift(newProduct);
    saveStore(store);
    res.status(201).json({ product: newProduct, products: store.products });
  });

  app.patch('/api/products/:id', (req, res) => {
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const { variantId, stockDelta, priceNzd } = req.body ?? {};
    const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
    if (!variant) {
      res.status(400).json({ error: 'Variant not found.' });
      return;
    }
    if (typeof stockDelta === 'number' && Number.isInteger(stockDelta)) {
      variant.stock = Math.max(0, variant.stock + stockDelta);
    }
    if (typeof priceNzd === 'number' && Number.isFinite(priceNzd) && priceNzd > 0) {
      variant.priceNzd = Math.round(priceNzd);
    }
    saveStore(store);
    res.json({ product, products: store.products });
  });

  // ---------------- ORDERS ----------------
  app.get('/api/orders', (req, res) => {
    const queryNum = cleanStr(req.query.orderNumber, 24).toUpperCase();
    if (queryNum) {
      const found = store.orders.filter((o) => o.orderNumber.toUpperCase().includes(queryNum));
      res.json({ orders: found });
      return;
    }
    res.json({ orders: store.orders });
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body ?? {};
    const customer = body.customer ?? {};
    const fullName = cleanStr(customer.fullName, 80);
    const email = cleanStr(customer.email, 120);
    const phone = cleanStr(customer.phone, 30);
    const address = cleanStr(customer.address, 140);
    const suburb = cleanStr(customer.suburb, 60);
    const postcode = cleanStr(customer.postcode, 12);
    const deliveryMethod = body.deliveryMethod === 'pukekohe_pickup' ? 'pukekohe_pickup' : 'nz_courier';
    const paymentMethod: Order['paymentMethod'] =
      body.paymentMethod === 'bank_transfer' || body.paymentMethod === 'pickup_cash'
        ? body.paymentMethod
        : 'card';
    const promoCode = cleanStr(body.promoCode, 24).toUpperCase();
    const shelterMealDonation = Boolean(body.shelterMealDonation);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!fullName || !email || !email.includes('@') || !phone) {
      res.status(400).json({ error: 'Please complete your name, valid email, and phone number.' });
      return;
    }
    if (deliveryMethod === 'nz_courier' && (!address || !suburb || !postcode)) {
      res.status(400).json({ error: 'Please enter your NZ delivery address, suburb, and postcode.' });
      return;
    }
    if (rawItems.length === 0 && !shelterMealDonation) {
      res.status(400).json({ error: 'Your bag is empty.' });
      return;
    }

    const validatedItems: OrderItem[] = [];
    for (const rawItem of rawItems) {
      const product = store.products.find((p) => p.id === rawItem.productId);
      const variant = product?.variants.find((v) => v.id === rawItem.variantId);
      const qty = Number(rawItem.quantity);
      if (!product || !variant || !Number.isInteger(qty) || qty <= 0 || qty > 20) {
        res.status(400).json({ error: 'One or more items in your bag are invalid.' });
        return;
      }
      if (variant.stock < qty) {
        res.status(409).json({
          error: `Sorry, only ${variant.stock} left in stock for ${product.name} (${variant.label}).`,
        });
        return;
      }
      validatedItems.push({
        productId: product.id,
        variantId: variant.id,
        name: product.name,
        variantLabel: variant.label,
        unitPriceNzd: variant.priceNzd,
        quantity: qty,
        lineTotalNzd: variant.priceNzd * qty,
      });
    }

    // Deduct stock after all items pass validation
    for (const item of validatedItems) {
      const product = store.products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (variant) {
        variant.stock -= item.quantity;
      }
    }

    const subtotalNzd = validatedItems.reduce((sum, item) => sum + item.lineTotalNzd, 0);
    const discountNzd = promoCode === 'PUPMATCH10' ? Math.round(subtotalNzd * 0.1) : 0;
    const netSubtotal = Math.max(0, subtotalNzd - discountNzd);
    const shippingNzd =
      deliveryMethod === 'pukekohe_pickup' || netSubtotal >= 120 || promoCode === 'FRANKLIN' || subtotalNzd === 0
        ? 0
        : 9.5;
    const donationNzd = shelterMealDonation ? 25 : 0;
    const totalNzd = Number((netSubtotal + shippingNzd + donationNzd).toFixed(2));

    const orderNumber = `PM-${store.nextOrderSeq}`;
    store.nextOrderSeq += 1;

    const newOrder: Order = {
      orderNumber,
      createdAt: new Date().toISOString(),
      status: 'Confirmed',
      customer: {
        fullName,
        email,
        phone,
        address: deliveryMethod === 'pukekohe_pickup' ? 'Pukekohe Pickup Hub (King St)' : address,
        suburb: deliveryMethod === 'pukekohe_pickup' ? 'Pukekohe' : suburb,
        postcode: deliveryMethod === 'pukekohe_pickup' ? '2120' : postcode,
      },
      deliveryMethod,
      paymentMethod,
      promoCode: promoCode || undefined,
      shelterMealDonation,
      items: validatedItems,
      subtotalNzd,
      discountNzd,
      shippingNzd,
      donationNzd,
      totalNzd,
    };

    store.orders.unshift(newOrder);
    saveStore(store);
    res.status(201).json({ order: newOrder, products: store.products });
  });

  app.patch('/api/orders/:orderNumber', (req, res) => {
    const order = store.orders.find((o) => o.orderNumber === req.params.orderNumber);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const allowed: Order['status'][] = ['Confirmed', 'Packing', 'Dispatched', 'Delivered'];
    const requested = req.body?.status;
    if (allowed.includes(requested)) {
      order.status = requested;
      saveStore(store);
    }
    res.json({ order });
  });

  // ---------------- DOGS & WORKSPACE ----------------
  app.get('/api/dogs', (_req, res) => {
    res.json({ dogs: store.dogs });
  });

  app.post('/api/dogs', (req, res) => {
    const body = req.body ?? {};
    const name = cleanStr(body.name, 50);
    const breed = cleanStr(body.breed, 80);
    const url = cleanStr(body.url, 300);
    if (!name || !breed) {
      res.status(400).json({ error: 'Dog name and breed are required.' });
      return;
    }
    const photoUrl = cleanStr(body.photoUrl, 300);
    if (!isSafeHttpUrl(url)) {
      res.status(400).json({ error: 'Listing URL must begin with http:// or https://.' });
      return;
    }
    if (photoUrl && !photoUrl.startsWith('/src/assets/') && !isSafeHttpUrl(photoUrl)) {
      res.status(400).json({ error: 'Photo URL must begin with http:// or https://.' });
      return;
    }

    const allowedRegions: Dog['region'][] = [
      'South Auckland / Franklin',
      'Auckland',
      'Hamilton',
      'Bay of Plenty / Tauranga',
      'Northland / Whangārei',
      'Wellington / Lower North Island',
      'Christchurch / South Island',
    ];
    const region: Dog['region'] = allowedRegions.includes(body.region)
      ? body.region
      : 'South Auckland / Franklin';
    const size: Dog['size'] = body.size === 'Medium' ? 'Medium' : 'Small';
    const feeNum = Math.max(0, Math.min(5000, Number(body.feeNum) || 350));

    const newDog: Dog = {
      id: `c_${Date.now()}`,
      name,
      breed,
      region,
      size,
      age: cleanStr(body.age, 30) || 'Logged listing',
      feeNum,
      shelterName: cleanStr(body.shelterName, 80) || 'Private / Rescue Listing',
      shelterAddress: cleanStr(body.shelterAddress, 160) || `${region}, New Zealand`,
      phone: cleanStr(body.phone, 30) || 'Contact via listing',
      photoUrl: photoUrl || undefined,
      url: url || undefined,
      kids: Boolean(body.kids ?? true),
      lowShed: Boolean(body.lowShed),
      soloOk: Boolean(body.soloOk ?? true),
      energy: body.energy === 'Medium' ? 'Medium' : 'Low-Medium',
      bio: cleanStr(body.bio, 300) || 'Logged from NZ family rescue search.',
    };

    store.dogs.unshift(newDog);
    if (!store.workspace.favorites.includes(newDog.id)) {
      store.workspace.favorites.unshift(newDog.id);
    }
    store.workspace.statuses[newDog.id] = 'Watching';
    saveStore(store);
    res.status(201).json({ dog: newDog, dogs: store.dogs, workspace: store.workspace });
  });

  // ---------------- ADOPTION APPLICATIONS (ONLINE & OFFLINE LOG) ----------------
  app.get('/api/applications', (_req, res) => {
    res.json({ applications: store.applications });
  });

  app.post('/api/applications', (req, res) => {
    const body = req.body ?? {};
    const dogId = cleanStr(body.dogId, 60);
    const dog = store.dogs.find((d) => d.id === dogId);
    const applicantName = cleanStr(body.applicantName, 80);
    const email = cleanStr(body.email, 120);
    const phone = cleanStr(body.phone, 30);
    const homeAddress = cleanStr(body.homeAddress, 160);

    if (!dog) {
      res.status(404).json({ error: 'Selected dog listing was not found.' });
      return;
    }
    if (!applicantName || !email || !email.includes('@') || !phone || !homeAddress) {
      res.status(400).json({ error: 'Please complete your name, email, phone number, and street address.' });
      return;
    }

    const validOrigins: WorkspaceState['origin'][] = [
      'Pukekohe',
      'Papakura / South Auckland',
      'Auckland Central',
      'Hamilton',
    ];
    const originSuburb: WorkspaceState['origin'] = validOrigins.includes(body.originSuburb)
      ? body.originSuburb
      : store.workspace.origin;
    const handoverMethod: AdoptionApplication['handoverMethod'] =
      body.handoverMethod === 'meet_halfway' || body.handoverMethod === 'pet_flight_courier'
        ? body.handoverMethod
        : 'drive_to_shelter';

    const application: AdoptionApplication = {
      id: `APP-${Date.now().toString().slice(-6)}`,
      dogId: dog.id,
      dogName: dog.name,
      dogBreed: dog.breed,
      shelterName: dog.shelterName,
      shelterPhone: dog.phone,
      shelterAddress: dog.shelterAddress,
      region: dog.region,
      mode: body.mode === 'offline' ? 'offline' : 'online',
      applicantName,
      email,
      phone,
      homeAddress,
      originSuburb,
      kidsAges: cleanStr(body.kidsAges, 80) || 'Family with respectful child',
      fencingType: cleanStr(body.fencingType, 80) || 'Fully fenced yard',
      soloHours: cleanStr(body.soloHours, 40) || '2–4 hours',
      handoverMethod,
      notes: cleanStr(body.notes, 600),
      createdAt: new Date().toISOString(),
    };

    store.applications.unshift(application);
    store.workspace.statuses[dog.id] = 'Inquiry Sent';
    if (!store.workspace.favorites.includes(dog.id)) {
      store.workspace.favorites.unshift(dog.id);
    }
    saveStore(store);
    res.status(201).json({ application, applications: store.applications, workspace: store.workspace });
  });

  app.get('/api/workspace', (_req, res) => {
    res.json({ workspace: store.workspace });
  });

  app.put('/api/workspace', (req, res) => {
    const body = req.body ?? {};
    const validOrigins = ['Pukekohe', 'Papakura / South Auckland', 'Auckland Central', 'Hamilton'];
    if (body.origin && validOrigins.includes(body.origin)) {
      store.workspace.origin = body.origin;
    }
    if (Array.isArray(body.favorites)) {
      store.workspace.favorites = body.favorites.filter((x: unknown) => typeof x === 'string').slice(0, 50);
    }
    if (body.statuses && typeof body.statuses === 'object') {
      store.workspace.statuses = body.statuses;
    }
    if (body.notes && typeof body.notes === 'object') {
      store.workspace.notes = body.notes;
    }
    if (body.onboarding && typeof body.onboarding === 'object') {
      store.workspace.onboarding = body.onboarding;
    }
    if ('quiz' in body) {
      store.workspace.quiz = body.quiz;
    }
    if (Array.isArray(body.botLogs)) {
      store.workspace.botLogs = body.botLogs.slice(0, 40);
    }
    if (body.kidVotes && typeof body.kidVotes === 'object') {
      store.workspace.kidVotes = body.kidVotes;
    }
    if (Array.isArray(body.kidNames)) {
      store.workspace.kidNames = body.kidNames.filter((x: unknown) => typeof x === 'string').slice(0, 30);
    }
    if (body.kidChores && typeof body.kidChores === 'object') {
      store.workspace.kidChores = body.kidChores;
    }
    saveStore(store);
    res.json({ workspace: store.workspace });
  });

  app.post('/api/workspace/reset', (_req, res) => {
    store.dogs = structuredClone(DEFAULT_DOGS);
    store.workspace = structuredClone(DEFAULT_WORKSPACE);
    saveStore(store);
    res.json({ dogs: store.dogs, workspace: store.workspace });
  });

  // ---------------- RED-FLAG LISTING ANALYZER ----------------
  app.post('/api/redflag', (req, res) => {
    const raw = cleanStr(req.body?.text, 3000);
    if (!raw) {
      res.status(400).json({ error: 'Paste listing text to analyze.' });
      return;
    }
    const text = raw.toLowerCase();
    const flags: string[] = [];
    const questions: string[] = [
      'Can we bring our daughter to meet the dog in a calm, neutral setting first?',
      'May we view current NZ Companion Animal Register (NZCAR) microchip & vet records?',
    ];

    if (text.includes('free to good home') || text.includes('free puppy')) {
      flags.push('“Free to good home” listing — verify ownership history and avoid hasty handovers.');
    }
    if (text.includes('not desexed') || text.includes('not yet desexed') || !text.includes('desex')) {
      flags.push('Desexing status is unclear or incomplete — confirm whether desexed or budget $350–$550 NZD.');
      questions.push('Has the dog been desexed, or is a SPCA/clinic voucher included?');
    }
    if (text.includes('not vaccinated') || text.includes('no vac') || !text.includes('vaccin')) {
      flags.push('Vaccination status not confirmed — ask for the vet vaccination booklet before pickup.');
    }
    if (text.includes('urgent') || text.includes('today only') || text.includes('asap')) {
      flags.push('Urgent rehome language — ask specifically why they are rehoming and request a second daytime visit.');
      questions.push('What prompted the urgent timeline, and how does the dog behave when left alone?');
    }
    if (text.includes('deposit') || text.includes('bank transfer first') || text.includes('courier')) {
      flags.push('Payment/shipping risk — never pay an upfront deposit or courier fee before meeting a dog in person.');
    }
    if (text.includes("hasn't been around") || text.includes('no kids') || text.includes('adult only')) {
      flags.push('Limited or cautious child history — arrange a slow, supervised introduction with your daughter.');
    }

    const riskLevel: 'Low' | 'Moderate' | 'Elevated' =
      flags.length >= 3 ? 'Elevated' : flags.length >= 1 ? 'Moderate' : 'Low';

    res.json({ riskLevel, flags, questions });
  });

  // ---------------- SERVER-SIDE MULTI-PROVIDER AI ADVISOR (GROQ / OPENAI / GEMINI) ----------------
  app.get('/api/ai/status', (_req, res) => {
    res.json({
      groq: Boolean(process.env.GROQ_API_KEY?.trim()),
      openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
      gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/ai', async (req, res) => {
    const prompt = cleanStr(req.body?.prompt, 1000);
    const requestedProvider = cleanStr(req.body?.provider, 20).toLowerCase() || 'auto';
    if (!prompt) {
      res.status(400).json({ error: 'Please enter a question.' });
      return;
    }

    const groqKey = process.env.GROQ_API_KEY?.trim();
    const openaiKey = process.env.OPENAI_API_KEY?.trim();
    const geminiKey = process.env.GEMINI_API_KEY?.trim();

    let chosen: 'groq' | 'openai' | 'gemini' | null = null;
    if (requestedProvider === 'groq' && groqKey) chosen = 'groq';
    else if (requestedProvider === 'openai' && openaiKey) chosen = 'openai';
    else if (requestedProvider === 'gemini' && geminiKey) chosen = 'gemini';
    else if (requestedProvider === 'auto') {
      if (groqKey) chosen = 'groq';
      else if (openaiKey) chosen = 'openai';
      else if (geminiKey) chosen = 'gemini';
    } else {
      res.status(503).json({
        error: `Requested provider (${requestedProvider}) key is not set in Settings > Secrets. Switch to an active provider or use the Offline Guide.`,
      });
      return;
    }

    if (!chosen) {
      res.status(503).json({
        error:
          'No AI key (GROQ_API_KEY, OPENAI_API_KEY, or GEMINI_API_KEY) is configured in Settings > Secrets yet. You can still use the Offline Guide below.',
      });
      return;
    }

    const origin = cleanStr(req.body?.origin, 60) || store.workspace.origin;
    const favIds = Array.isArray(req.body?.favoriteIds) ? req.body.favoriteIds : store.workspace.favorites;
    const favDogs = store.dogs
      .filter((d) => favIds.includes(d.id))
      .map((d) => `${d.name} (${d.breed}, ${d.size}, ${d.region}, $${d.feeNum} NZD, ${d.lowShed ? 'low-shed' : 'sheds'})`)
      .join('; ');
    const bagSummary = Array.isArray(req.body?.cartSummary) ? req.body.cartSummary.join(', ') : '';

    const systemInstruction =
      `You are PupMatch NZ Advisor, a warm, practical New Zealand family dog adoption and outfitting guide. ` +
      `The family lives near ${origin} and searches across Auckland, South Auckland/Franklin, and Hamilton. ` +
      `Shortlisted dogs: ${favDogs || 'none yet'}. ` +
      `Items in shopping bag: ${bagSummary || 'none'}. ` +
      `Give concise, trustworthy advice tailored to NZ councils, SPCA/rescues, gentle child introductions, and small-to-medium dog care.`;

    try {
      if (chosen === 'groq' && groqKey) {
        const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: prompt },
            ],
            temperature: 0.5,
            max_tokens: 600,
          }),
        });
        const data = (await resp.json()) as {
          choices?: { message?: { content?: string } }[];
          error?: { message?: string };
        };
        if (!resp.ok) {
          throw new Error(data.error?.message || `Groq HTTP ${resp.status}`);
        }
        const reply = data.choices?.[0]?.message?.content?.trim();
        if (!reply) throw new Error('Groq returned an empty response.');
        res.json({ reply, model: 'Groq · Llama 3.3 70B' });
        return;
      }

      if (chosen === 'openai' && openaiKey) {
        const resp = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: prompt },
            ],
            temperature: 0.5,
            max_tokens: 600,
          }),
        });
        const data = (await resp.json()) as {
          choices?: { message?: { content?: string } }[];
          error?: { message?: string };
        };
        if (!resp.ok) {
          throw new Error(data.error?.message || `OpenAI HTTP ${resp.status}`);
        }
        const reply = data.choices?.[0]?.message?.content?.trim();
        if (!reply) throw new Error('OpenAI returned an empty response.');
        res.json({ reply, model: 'OpenAI · GPT-4o mini' });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey: geminiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: systemInstruction,
        store: false,
      });
      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try rephrasing.' });
        return;
      }
      res.json({ reply, model: 'Gemini 4 Hydrogen' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach AI service.';
      res.status(502).json({ error: `AI Advisor error: ${message}` });
    }
  });

  // ---------------- VITE OR STATIC SERVE ----------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PupMatch NZ server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
