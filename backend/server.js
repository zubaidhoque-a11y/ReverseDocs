require('./src/config/env');

const http = require('node:http');
const app = require('./src/app');
const connectDB = require('./src/db/db');
const env = require('./src/config/env');
const mongoose = require('mongoose');

let server;
let shuttingDown = false;

const startServer = async () => {
  await connectDB();

  server = http.createServer(app);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(env.port, () => {
      server.removeListener('error', reject);
      resolve();
    });
  });

  console.log(`ReverseDocs API listening on port ${env.port} (${env.nodeEnv})`);
};

const shutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}; shutting down gracefully.`);

  try {
    if (server?.listening) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    await mongoose.disconnect();
    process.exitCode = 0;
  } catch {
    console.error('Graceful shutdown failed.');
    process.exitCode = 1;
  }
};

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

startServer().catch(async () => {
  console.error('Server startup failed. Check the configuration and database availability.');
  try {
    await mongoose.disconnect();
  } catch {
    console.error('MongoDB cleanup after startup failure failed.');
  }
  process.exitCode = 1;
});
