const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
    const passwordHash = await bcrypt.hash('password123', 10);

    await prisma.professor.upsert({
        where: { email: 'prof@college.edu' },
        update: {
            name: 'Demo Professor',
            passwordHash: passwordHash
        },
        create: {
            name: 'Demo Professor',
            email: 'prof@college.edu',
            passwordHash: passwordHash
        }
    });

    console.log('Demo professor created successfully.');
    console.log('Email: prof@college.edu');
    console.log('Password: password123');
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());