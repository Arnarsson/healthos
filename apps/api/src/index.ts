import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import multer from 'multer';
import pino from 'pino';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { addMacros, macrosForPortion, zeroMacros, type FoodItem, type Macros, type Suggestion } from '@aegis/shared';

const logger = pino({ level: process.env.NODE_ENV === 'production' ? 'info' : 'debug' });
const prisma = new PrismaClient();
const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Static serve uploaded images (dev only)
const uploadsDir = path.join(process.cwd(), 'apps', 'api', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// Multer setup for file uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname || '.jpg');
    cb(null, `${unique}${ext}`);
  },
});
const upload = multer({ storage });

// --- Mock nutrition dataset (per 100g) ---
const NUTRITION_DB: Record<string, Macros> = {
  'cheasy skyr 0.2%': { kcal: 63, protein: 11, carbs: 4, fat: 0.2 },
  'egg': { kcal: 155, protein: 13, carbs: 1.1, fat: 11 },
  'banana': { kcal: 89, protein: 1.1, carbs: 22.8, fat: 0.3 },
  'oats': { kcal: 379, protein: 13.2, carbs: 67.7, fat: 6.5 },
  'skyr': { kcal: 63, protein: 11, carbs: 4, fat: 0.2 },
};

function findNutritionPer100g(name: string): Macros | null {
  const key = name.toLowerCase();
  // naive lookup
  for (const k of Object.keys(NUTRITION_DB)) {
    if (key.includes(k)) return NUTRITION_DB[k];
  }
  return null;
}

// Simple vision mock: infer items from filename or defaults
async function visionSuggest(filePath?: string): Promise<FoodItem[]> {
  const base = filePath ? path.basename(filePath).toLowerCase() : '';
  const items: FoodItem[] = [];
  if (base.includes('egg')) {
    items.push({ name: 'Egg', grams: 100, per100g: NUTRITION_DB['egg'], source: 'mock' });
  }
  if (base.includes('skyr') || base.includes('cheasy')) {
    items.push({ name: 'Cheasy Skyr 0.2%', grams: 200, per100g: NUTRITION_DB['cheasy skyr 0.2%'], source: 'mock' });
  }
  if (base.includes('banana')) {
    items.push({ name: 'Banana', grams: 120, per100g: NUTRITION_DB['banana'], source: 'mock' });
  }
  // fallback single item
  if (items.length === 0) {
    items.push({ name: 'Skyr', grams: 200, per100g: NUTRITION_DB['skyr'], source: 'mock' });
  }
  return items;
}

function computeTotals(items: FoodItem[]): Macros {
  return items.reduce((acc, it) => addMacros(acc, macrosForPortion(it.per100g, it.grams)), zeroMacros);
}

// POST /api/food/suggest (multipart file or imageUrl)
app.post('/api/food/suggest', upload.single('image'), async (req, res) => {
  try {
    let photoUrl: string | undefined;
    let filePath: string | undefined;
    if (req.file) {
      filePath = req.file.path;
      photoUrl = `/uploads/${req.file.filename}`;
    } else if (req.body.imageUrl) {
      photoUrl = String(req.body.imageUrl);
    }

    const items = await visionSuggest(filePath);
    const totals = computeTotals(items);
    const suggestion: Suggestion = { items, totals, confidence: 0.7 };
    res.json({ photoUrl, suggestion });
  } catch (e) {
    logger.error(e);
    res.status(500).json({ error: 'failed_to_suggest' });
  }
});

// POST /api/meals (confirm & save)
const mealSchema = z.object({
  userId: z.string().optional(),
  takenAt: z.string().datetime(),
  photoUrl: z.string().optional(),
  items: z.array(
    z.object({
      name: z.string(),
      brand: z.string().optional(),
      ean: z.string().optional(),
      grams: z.number().int().positive(),
      per100g: z.object({ kcal: z.number(), protein: z.number(), carbs: z.number(), fat: z.number() }),
      source: z.enum(['vision', 'barcode', 'manual', 'api', 'mock'])
    })
  ),
  confidence: z.number().min(0).max(1).default(0.7)
});

async function getDefaultUserId() {
  const user = await prisma.user.upsert({
    where: { email: 'demo@aegis.local' },
    update: {},
    create: { email: 'demo@aegis.local', profile: { create: {} } }
  });
  return user.id;
}

app.post('/api/meals', async (req, res) => {
  try {
    const body = mealSchema.parse(req.body);
    const userId = body.userId || await getDefaultUserId();
    const totals = computeTotals(body.items as FoodItem[]);

    const meal = await prisma.meal.create({
      data: {
        userId,
        takenAt: new Date(body.takenAt),
        photoUrl: body.photoUrl,
        confidence: body.confidence,
        totalsKcal: Math.round(totals.kcal),
        totalsProtein: totals.protein,
        totalsCarbs: totals.carbs,
        totalsFat: totals.fat,
        items: {
          create: body.items.map((it: FoodItem) => ({
            name: it.name,
            brand: it.brand,
            ean: it.ean,
            grams: Math.round(it.grams),
            per100Kcal: Math.round(it.per100g.kcal),
            per100Protein: it.per100g.protein,
            per100Carbs: it.per100g.carbs,
            per100Fat: it.per100g.fat,
            source: it.source,
          }))
        }
      },
      include: { items: true }
    });

    // upsert daily total
    const dateKey = new Date(body.takenAt);
    const day = new Date(Date.UTC(dateKey.getUTCFullYear(), dateKey.getUTCMonth(), dateKey.getUTCDate()));
    await prisma.dailyTotal.upsert({
      where: { userId_date: { userId, date: day } },
      update: {
        kcal: { increment: Math.round(totals.kcal) },
        protein: { increment: totals.protein },
        carbs: { increment: totals.carbs },
        fat: { increment: totals.fat },
      },
      create: {
        userId,
        date: day,
        kcal: Math.round(totals.kcal),
        protein: totals.protein,
        carbs: totals.carbs,
        fat: totals.fat,
      }
    });

    res.json({ meal });
  } catch (e) {
    logger.error(e);
    res.status(400).json({ error: 'invalid_payload' });
  }
});

// GET /api/daily-totals?date=YYYY-MM-DD&userId=1
app.get('/api/daily-totals', async (req, res) => {
  const userId = typeof req.query.userId === 'string' && req.query.userId.length > 0
    ? String(req.query.userId)
    : await getDefaultUserId();
  const dateStr = String(req.query.date || new Date().toISOString().slice(0, 10));
  const day = new Date(dateStr + 'T00:00:00.000Z');

  const dt = await prisma.dailyTotal.findUnique({ where: { userId_date: { userId, date: day } } });
  const goal = await prisma.goal.findFirst({
    where: { userId },
    orderBy: { effectiveFrom: 'desc' }
  });
  res.json({
    date: dateStr,
    totals: dt ? { kcal: dt.kcal, protein: dt.protein, carbs: dt.carbs, fat: dt.fat } : zeroMacros,
    goals: goal ? { kcal: goal.kcal, protein: goal.protein, carbs: goal.carbs, fat: goal.fat } : undefined
  });
});

// POST /api/goals { userId, kcal, protein, carbs, fat }
const goalsSchema = z.object({
  userId: z.string().optional(),
  kcal: z.number().int().positive(),
  protein: z.number().int().positive(),
  carbs: z.number().int().positive(),
  fat: z.number().int().positive(),
});
app.post('/api/goals', async (req, res) => {
  try {
    const g = goalsSchema.parse(req.body);
    const userId = g.userId || await getDefaultUserId();
    const goal = await prisma.goal.create({ data: { ...g, userId } });
    res.json({ goal });
  } catch (e) {
    logger.error(e);
    res.status(400).json({ error: 'invalid_payload' });
  }
});

// POST /api/metrics [{ type, value, unit, source, timestamp }]
const metricSchema = z.object({
  type: z.string(),
  value: z.number(),
  unit: z.string(),
  source: z.string().default('app'),
  timestamp: z.string().datetime(),
});
app.post('/api/metrics', async (req, res) => {
  try {
    const userId = await getDefaultUserId();
    const items = z.array(metricSchema).parse(req.body);
    const created = await prisma.$transaction(items.map((m) => prisma.healthMetric.create({ data: { ...m, userId, timestamp: new Date(m.timestamp) } })));
    res.json({ inserted: created.length });
  } catch (e) {
    logger.error(e);
    res.status(400).json({ error: 'invalid_metrics' });
  }
});

// GET /health
app.get('/health', (_req, res) => res.json({ ok: true }));

const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  logger.info(`API listening on http://localhost:${port}`);
});
