import { PrismaClient } from '../generated/prisma/index.js';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is required');
}

const adapter = new PrismaPg(connectionString);
const prisma = new PrismaClient({ adapter });

const SECTIONS = [
  {
    slug: 'campus-feed',
    name: 'Campus Feed',
    description: 'Useful campus-wide posts, announcements, and updates.',
    icon: '🏠',
    sortOrder: 0,
  },
  {
    slug: 'confessions',
    name: 'Confessions',
    description: 'Anonymous personal posts with stricter safety controls.',
    icon: '🎭',
    sortOrder: 1,
  },
  {
    slug: 'questions',
    name: 'Questions & Help',
    description: 'Academics, campus life, advice, lost-and-found, practical help.',
    icon: '❓',
    sortOrder: 2,
  },
  {
    slug: 'discussions',
    name: 'Discussions',
    description: 'Opinions, debates, culture, memes, and general conversation.',
    icon: '💬',
    sortOrder: 3,
  },
  {
    slug: 'resources',
    name: 'Resources',
    description: 'Notes, guides, links, opportunities, and useful student information.',
    icon: '📚',
    sortOrder: 4,
  },
  {
    slug: 'events',
    name: 'Events',
    description: 'Campus calendar, event details, and RSVP.',
    icon: '📅',
    sortOrder: 5,
  },
  {
    slug: 'society-clubs',
    name: 'Society & Clubs',
    description: 'Verified society and club announcements and events.',
    icon: '🏛️',
    sortOrder: 6,
  },
];

async function main() {
  console.log('Seeding sections...');

  for (const section of SECTIONS) {
    await prisma.section.upsert({
      where: { slug: section.slug },
      update: {
        name: section.name,
        description: section.description,
        icon: section.icon,
        sortOrder: section.sortOrder,
      },
      create: section,
    });
    console.log(`  ✓ ${section.name}`);
  }

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
