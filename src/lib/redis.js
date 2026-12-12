// redis.js
// Shared Redis client for all application data: blog posts and interactions.
const Redis = require("ioredis");

const REDIS_URL = process.env.REDIS_URL;

// Initialize the client once so serverless invocations and dev hot-reloads reuse it.
let cached = global.redis || (global.redis = { client: null });

async function redisConnect() {
  // Return existing client if available
  if (cached.client) {
    return cached.client;
  }

  if (!REDIS_URL) {
    throw new Error(
      "REDIS_URL is not set. App data is stored in Redis — set REDIS_URL in your environment (see .env.example)."
    );
  }

  // Create a new client. `rediss://` URLs enable TLS automatically, which
  // is what managed providers (Upstash, Vercel KV, etc.) expect.
  const client = new Redis(REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: 3,
  });

  // Add error handler to client
  client.on("error", (err) => {
    console.error("Unexpected error on Redis client", err);
    // On critical error, clear the cached client so a new one can be created
    cached.client = null;
  });

  try {
    // Test the connection
    await client.connect();
    await client.ping();
    console.log("Connected to Redis successfully");
    cached.client = client;
    return client;
  } catch (error) {
    console.error("Failed to connect to Redis:", error);
    try {
      client.disconnect();
    } catch {}
    throw new Error(`Redis connection failed: ${error.message}`);
  }
}

module.exports = redisConnect;
