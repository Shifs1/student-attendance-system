import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const defaultEmail = 'admin@college.edu';
  const existingProf = await prisma.professor.findUnique({
    where: { email: defaultEmail }
  });

  if (!existingProf) {
    const passwordHash = await bcrypt.hash('password123', 10);
    const professor = await prisma.professor.create({
      data: {
        email: defaultEmail,
        passwordHash,
        name: 'Dr. Sarah Jenkins'
      }
    });
    console.log('Created default professor account:');
    console.log(`Email: ${professor.email}`);
    console.log('Password: password123');
  } else {
    console.log('Default professor account already exists.');
  }

  console.log('Database seeding complete.');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
