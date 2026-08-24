import mongoose from "mongoose";
import { env } from "@/config/env";
import { logger } from "@/lib/logger";

/**
 * In serverless / dev-hot-reload environments, modules can be re-evaluated
 * on every request. Without caching the connection on `globalThis`, each
 * invocation would open a brand new connection to MongoDB, quickly
 * exhausting the connection pool. This is the standard Next.js + Mongoose
 * pattern.
 */
const globalForMongoose = globalThis;

let cached = globalForMongoose.__mongooseCache;
if (!cached) {
  cached = globalForMongoose.__mongooseCache = { conn: null, promise: null };
}

export async function connectToDatabase() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    mongoose.set("strictQuery", true);

    cached.promise = mongoose
      .connect(env.MONGODB_URI, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10_000,
      })
      .then((mongooseInstance) => {
        logger.info("MongoDB connected");
        return mongooseInstance;
      })
      .catch((error) => {
        cached.promise = null;
        logger.error("MongoDB connection failed", error);
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

export default connectToDatabase;
