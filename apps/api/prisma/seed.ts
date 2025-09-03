import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Single test user
  const user = await prisma.user.upsert({
    where: { email: 'demo@aegis.local' },
    update: {},
    create: { email: 'demo@aegis.local', profile: { create: {} } },
    include: { profile: true }
  });

  // Default macro goals
  await prisma.goal.create({
    data: { userId: user.id, kcal: 2400, protein: 180, carbs: 230, fat: 75 }
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});

