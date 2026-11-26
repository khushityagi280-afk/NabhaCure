/**
 * Dev launcher — starts an in-memory MongoDB instance (mongodb-memory-server)
 * then boots the Express server against it and seeds demo data.
 *
 * Use this when you don't have a local/Atlas MongoDB and just want to run
 * the backend for development/demo. Data is lost on restart.
 *
 * Usage: node dev-server.js
 */
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

/** Poll until the default mongoose connection is open. */
function waitForConnection(timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const check = () => {
      if (mongoose.connection.readyState === 1) return resolve();
      if (Date.now() - started > timeoutMs) {
        return reject(new Error("Timed out waiting for the MongoDB connection."));
      }
      setTimeout(check, 100);
    };
    check();
  });
}

async function start() {
  console.log("⏳ Starting in-memory MongoDB...");
  const mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri();
  process.env.MONGO_URI = uri;
  console.log(`✅ In-memory MongoDB running at ${uri}`);

  // Import server after setting MONGO_URI so it connects to the in-memory DB
  await import("./server.js");

  // Seed demo data once the connection is up (idempotent — safe on every boot)
  try {
    await waitForConnection();
    const { seedDemoData } = await import("./scripts/seed.js");
    await seedDemoData();
  } catch (err) {
    console.warn("⚠️  Demo seed skipped:", err.message);
  }
}

start().catch((err) => {
  console.error("Failed to start dev server:", err);
  process.exit(1);
});
