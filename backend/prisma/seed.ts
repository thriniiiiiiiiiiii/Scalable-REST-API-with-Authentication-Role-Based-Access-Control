import { PrismaClient, Role, Status } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const SALT_ROUNDS = 12;

  // Create admin user
  const adminPassword = await bcrypt.hash('Admin123!', SALT_ROUNDS);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {},
    create: {
      email: 'admin@demo.com',
      passwordHash: adminPassword,
      role: Role.ADMIN,
    },
  });
  console.log(`✅ Admin user created: ${admin.email} (password: Admin123!)`);

  // Create regular user
  const userPassword = await bcrypt.hash('User123!', SALT_ROUNDS);
  const user = await prisma.user.upsert({
    where: { email: 'user@demo.com' },
    update: {},
    create: {
      email: 'user@demo.com',
      passwordHash: userPassword,
      role: Role.USER,
    },
  });
  console.log(`✅ Regular user created: ${user.email} (password: User123!)`);

  // Create 10 tasks
  const tasks = [
    { title: 'Design API architecture', description: 'Create the overall API structure with Express.js and TypeScript', status: Status.DONE, userId: admin.id },
    { title: 'Implement JWT authentication', description: 'Set up access and refresh token flow with rotation', status: Status.DONE, userId: admin.id },
    { title: 'Set up PostgreSQL with Prisma', description: 'Configure Prisma ORM with PostgreSQL database', status: Status.DONE, userId: admin.id },
    { title: 'Configure Redis caching', description: 'Implement Redis cache with X-Cache headers for GET /tasks', status: Status.IN_PROGRESS, userId: admin.id },
    { title: 'Write Swagger documentation', description: 'Add JSDoc annotations for all 13+ endpoints', status: Status.TODO, userId: admin.id },
    { title: 'Build React dashboard', description: 'Create the frontend with Vite, React, and Tailwind CSS', status: Status.TODO, userId: user.id },
    { title: 'Implement silent token refresh', description: 'Set up axios interceptor for automatic 401 retry', status: Status.TODO, userId: user.id },
    { title: 'Add error toast notifications', description: 'Create toast component for API error feedback', status: Status.IN_PROGRESS, userId: user.id },
    { title: 'Write Docker deployment config', description: 'Create Dockerfile and docker-compose.yml for one-command setup', status: Status.DONE, userId: user.id },
    { title: 'Create README documentation', description: 'Write comprehensive README with badges, quick-start, and scalability note', status: Status.TODO, userId: user.id },
  ];

  for (const task of tasks) {
    await prisma.task.create({ data: task });
  }
  console.log(`✅ Created ${tasks.length} demo tasks`);

  console.log('\n🎉 Seeding complete!');
  console.log('─────────────────────────────────');
  console.log('Demo Credentials:');
  console.log('  Admin: admin@demo.com / Admin123!');
  console.log('  User:  user@demo.com  / User123!');
  console.log('─────────────────────────────────');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
