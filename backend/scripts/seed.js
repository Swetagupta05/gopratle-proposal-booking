const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const { seedDatabase } = require('../src/utils/seedData');

async function main() {
  try {
    await connectDB(env.mongodbUri);
    const result = await seedDatabase();
    console.log('[GoPratle Seed] Database seeded successfully:', result.counts);
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('[GoPratle Seed] Failed to seed database:', err);
    await disconnectDB().catch(() => {});
    process.exit(1);
  }
}

main();
