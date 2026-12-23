import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var __mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis.__mongooseCache ?? {
  conn: null,
  promise: null,
};

globalThis.__mongooseCache = cached;

/**
 * Connects to MongoDB and reuses a single cached connection across
 * Next.js hot reloads and serverless/route handler invocations.
 */
export async function connectToDatabase(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not defined. Add it to .env.local before connecting."
    );
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      // Conservative pool for Next.js non-blocking I/O route handlers
      maxPoolSize: 10,
      // Avoid keeping idle connections open when routes are inactive
      minPoolSize: 0,
      // Close idle connections after 30s to avoid stale sockets
      maxIdleTimeMS: 30_000,
      // Fail fast within 5s if the MongoDB server/cluster is unreachable
      serverSelectionTimeoutMS: 5_000,
      // Prevent hanging queries beyond 30s
      socketTimeoutMS: 30_000,
      // Fail immediately instead of buffering operations when disconnected
      bufferCommands: false,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}
