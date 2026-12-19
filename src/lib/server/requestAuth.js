import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { connectDB } from './db.js';
import UserModel from './models/AddUser.js';

export function json(data, status = 200) {
  return NextResponse.json(data, { status });
}

export async function getAuthUser(req) {
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  try {
    const secret = process.env.JWT_SECRET || 'dev-secret-change-me';
    const payload = jwt.verify(token, secret);
    await connectDB();
    const user = await UserModel.findById(payload.id).select('_id username email DOB role isActive avatar');
    if (!user || user.isActive === false) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requireAuth(req) {
  const user = await getAuthUser(req);
  if (!user) return { error: json({ success: false, message: 'Authentication required' }, 401) };
  return { user };
}

export async function requireAdmin(req) {
  const auth = await requireAuth(req);
  if (auth.error) return auth;
  if (auth.user.role !== 'admin') return { error: json({ success: false, message: 'Admin access required' }, 403) };
  return auth;
}
