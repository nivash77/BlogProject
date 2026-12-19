import mongoose from 'mongoose';

const MONGODB_URL = process.env.MONGODB_URL || process.env.MONGODB_URI;

let cached = global._mongoose;
if (!cached) cached = global._mongoose = { conn: null, promise: null };

export async function connectDB() {
  if (cached.conn) return cached.conn;
  if (!MONGODB_URL) throw new Error('MONGODB_URL is not configured');
  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URL).then((m) => m);
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
