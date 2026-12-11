const env = require('./config/env');
const { connectDB, disconnectDB, isTransactionSupported } = require('./config/db');
const createApp = require('./app');

async function start() {
  try {
    await connectDB(env.mongodbUri);
    const app = createApp();

    const server = app.listen(env.port, () => {
      console.log(
        `[GoPratle API] Listening on port ${env.port} | DB connected | Transactions: ${
          isTransactionSupported() ? 'replica-set' : 'standalone-optimistic-fallback'
        }`
      );
    });

    const shutdown = async (signal) => {
      console.log(`[GoPratle API] Received ${signal}, shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[GoPratle API] Failed to start:', err);
    process.exit(1);
  }
}

start();
