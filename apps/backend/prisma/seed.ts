import 'dotenv/config';
import bcrypt from 'bcrypt';
import { prisma } from '../src/lib/prisma.js';
import { Prisma } from '../src/generated/prisma/client.js';

const GARMENTS: {
  name: string;
  type: string;
  basePrice: number;
  sizes: string[];
  variants: { colorName: string; colorHex: string; stock: number }[];
}[] = [
  {
    name: 'Classic T-Shirt',
    type: 't-shirt',
    basePrice: 2000,
    sizes: ['S', 'M', 'L', 'XL'],
    variants: [
      { colorName: 'Black', colorHex: '#1f2937', stock: 25 },
      { colorName: 'White', colorHex: '#f3f4f6', stock: 25 },
      { colorName: 'Navy', colorHex: '#1e3a8a', stock: 20 },
    ],
  },
  {
    name: 'Oversized Hoodie',
    type: 'hoodie',
    basePrice: 4500,
    sizes: ['S', 'M', 'L', 'XL'],
    variants: [
      { colorName: 'Black', colorHex: '#111827', stock: 15 },
      { colorName: 'Grey', colorHex: '#6b7280', stock: 12 },
      { colorName: 'Sage', colorHex: '#6f8f6f', stock: 10 },
    ],
  },
  {
    name: 'Tank Top',
    type: 'tank-top',
    basePrice: 1500,
    sizes: ['S', 'M', 'L', 'XL'],
    variants: [
      { colorName: 'White', colorHex: '#f9fafb', stock: 20 },
      { colorName: 'Black', colorHex: '#1f2937', stock: 18 },
    ],
  },
  {
    name: 'Long Sleeve',
    type: 'long-sleeve',
    basePrice: 2500,
    sizes: ['S', 'M', 'L', 'XL'],
    variants: [
      { colorName: 'Black', colorHex: '#1f2937', stock: 18 },
      { colorName: 'Bordeaux', colorHex: '#7f1d1d', stock: 15 },
    ],
  },
  {
    name: 'Polo Shirt',
    type: 'polo',
    basePrice: 3000,
    sizes: ['S', 'M', 'L', 'XL'],
    variants: [
      { colorName: 'Navy', colorHex: '#1e3a8a', stock: 15 },
      { colorName: 'Red', colorHex: '#b91c1c', stock: 12 },
      { colorName: 'White', colorHex: '#f8fafc', stock: 15 },
    ],
  },
];

const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL ?? '';

const MOCKUPS: Record<string, string> = {
  'Classic T-Shirt|Black': `${R2_PUBLIC_URL}/uploads/2465bbdb-323b-4c13-83bd-193aaf76e2a8-classic-t-shirt-black.png`,
  'Classic T-Shirt|White': `${R2_PUBLIC_URL}/uploads/5ab9d276-1697-44a1-bef5-1e22fd540f80-classic-t-shirt-white.png`,
  'Classic T-Shirt|Navy': `${R2_PUBLIC_URL}/uploads/f1c3d9e6-1f83-4f2f-af3f-5a9ba643abef-classic-t-shirt-navy.png`,
  'Oversized Hoodie|Black': `${R2_PUBLIC_URL}/uploads/1df83158-f000-428e-92fb-50a337a54345-oversized-hoodie-black.png`,
  'Oversized Hoodie|Grey': `${R2_PUBLIC_URL}/uploads/a42bdcaa-8dc0-4fca-bcc8-646d8bee9aec-oversized-hoodie-grey.png`,
  'Oversized Hoodie|Sage': `${R2_PUBLIC_URL}/uploads/91deb8a7-d9f8-4389-a32b-d7bb15308a7f-oversized-hoodie-sage.png`,
  'Tank Top|White': `${R2_PUBLIC_URL}/uploads/80a05783-d327-437e-816d-5aa1ea309a05-tank-top-white.png`,
  'Tank Top|Black': `${R2_PUBLIC_URL}/uploads/f03d0191-5fbc-4187-83e8-8b8d76d5d7e2-tank-top-black.png`,
  'Long Sleeve|Black': `${R2_PUBLIC_URL}/uploads/e283d4eb-3cb0-450f-838c-df368a02ccf1-long-sleeve-black.png`,
  'Long Sleeve|Bordeaux': `${R2_PUBLIC_URL}/uploads/dae19bb9-194f-4fab-850e-a41b9c0a7465-long-sleeve-bordeaux.png`,
  'Polo Shirt|Navy': `${R2_PUBLIC_URL}/uploads/017e339a-40d9-4e52-ad2e-aa42f5741021-polo-shirt-navy.png`,
  'Polo Shirt|Red': `${R2_PUBLIC_URL}/uploads/9fbb0b92-f8bf-487d-a901-fe93e719935c-polo-shirt-red.png`,
  'Polo Shirt|White': `${R2_PUBLIC_URL}/uploads/a865270d-b036-4d33-a44d-7b09bf76658a-polo-shirt-white.png`,
};

function mockupUrl(garmentName: string, colorName: string): string {
  const url = MOCKUPS[`${garmentName}|${colorName}`];
  if (!url) throw new Error(`No mockup URL for ${garmentName} / ${colorName}`);
  return url;
}

const ROLLS: { name: string; widthCm: number; pricePerMeter: number; stockMeters: number }[] = [
  { name: 'A4 Film Roll', widthCm: 30, pricePerMeter: 500, stockMeters: 25 },
  { name: 'A3 Film Roll', widthCm: 43, pricePerMeter: 750, stockMeters: 15 },
  { name: '50cm Film Roll', widthCm: 50, pricePerMeter: 950, stockMeters: 10 },
];

async function seedAdmin(): Promise<void> {
  const email = process.env.ADMIN_SEED_EMAIL;
  const password = process.env.ADMIN_SEED_PASSWORD;

  if (!email || !password) {
    console.log('seed admin skipped: ADMIN_SEED_EMAIL or ADMIN_SEED_PASSWORD not set');
    return;
  }

  const existing = await prisma.admin.findUnique({ where: { email } });
  if (existing) {
    console.log(`seed admin skipped: ${email} already exists`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.admin.create({ data: { email, passwordHash } });
  console.log(`seeded admin: ${email}`);
}

async function seedGarments(): Promise<void> {
  for (const garment of GARMENTS) {
    const existing = await prisma.garment.findFirst({ where: { name: garment.name } });
    if (existing) {
      console.log(`seed garment skipped: ${garment.name} already exists`);
      continue;
    }

    const data: Prisma.GarmentCreateInput = {
      name: garment.name,
      type: garment.type,
      basePrice: garment.basePrice,
      sizes: garment.sizes,
      variants: {
        create: garment.variants.map((v) => ({
          colorName: v.colorName,
          colorHex: v.colorHex,
          mockupImageUrl: mockupUrl(garment.name, v.colorName),
          printArea: { x: 150, y: 200, width: 300, height: 350 },
          stock: v.stock,
        })),
      },
    };

    await prisma.garment.create({ data });
    console.log(`seeded garment: ${garment.name} (${garment.variants.length} variants)`);
  }
}

async function seedRolls(): Promise<void> {
  for (const roll of ROLLS) {
    const existing = await prisma.dTFRoll.findFirst({ where: { name: roll.name } });
    if (existing) {
      console.log(`seed roll skipped: ${roll.name} already exists`);
      continue;
    }

    await prisma.dTFRoll.create({
      data: { name: roll.name, widthCm: roll.widthCm, pricePerMeter: roll.pricePerMeter, stockMeters: roll.stockMeters },
    });
    console.log(`seeded roll: ${roll.name}`);
  }
}

async function main(): Promise<void> {
  await seedAdmin();
  await seedGarments();
  await seedRolls();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
