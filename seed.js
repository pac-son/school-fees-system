const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Hash the password securely
  const hashedPassword = await bcrypt.hash('password123', 10);

  // Create the first admin
  const admin = await prisma.user.upsert({
    where: { email: 'admin@school.com' },
    update: {},
    create: {
      email: 'admin@school.com',
      name: 'System Administrator',
      password: hashedPassword,
      phone: '08012345678',
      role: 'ADMIN',
    },
  });

  // Create the bursar
  const bursar = await prisma.user.upsert({
    where: { email: 'bursar@school.com' },
    update: {},
    create: {
      email: 'bursar@school.com',
      name: 'Chief Bursar',
      password: hashedPassword,
      phone: '08123456789',
      role: 'BURSAR',
    },
  });

  console.log("Success! Users created:");
  console.log(admin);
  console.log(bursar);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });