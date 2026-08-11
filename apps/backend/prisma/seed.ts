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
          mockupImageUrl: `https://placehold.co/600x800?text=${garment.name.replace(/ /g, '+')}`,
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
