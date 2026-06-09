const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const professors = await prisma.professor.findMany();
  console.log("Current professors in DB:", JSON.stringify(professors, null, 2));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
