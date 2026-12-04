import mongoose from "mongoose";

type MongooseCache = {
  connection: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache;
};

const cache = (globalForMongoose.mongooseCache ??= {
  connection: null,
  promise: null,
});

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.connection) {
    return cache.connection;
  }

  const uri = process.env.DATABASE_URL;

  if (!uri) {
    throw new Error("Please define DATABASE_URL in your environment variables.");
  }

  // Share an in-flight connection between concurrent requests.
  cache.promise ??= mongoose.connect(uri);

  try {
    cache.connection = await cache.promise;
    return cache.connection;
  } catch (error) {
    // Allow the next request to retry after a failed connection attempt.
    cache.promise = null;
    throw error;
  }
}