const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log("Updating Test Parent with hashed password...");

  // Hash the password just like we did for the Admin/Bursar
  const hashedPassword = await bcrypt.hash('password', 10);

  const parent = await prisma.user.upsert({
    where: { email: 'parent@school.com' },
    update: {
      password: hashedPassword, // This fixes the login issue!
    },
    create: {
      email: 'parent@school.com',
      name: 'Test Parent',
      password: hashedPassword,
      phone: '08011223344',
      role: 'PARENT',
    },
  });

  console.log("Success! Parent account is now fully active.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });