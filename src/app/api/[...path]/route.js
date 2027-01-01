export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { connectDB } from '@/lib/server/db';
import { signToken, safeUser } from '@/lib/server/auth';
import { getAuthUser, json } from '@/lib/server/requestAuth';
import { notifyUser, sendNotificationEmail } from '@/lib/server/notify';
import UserModel from '@/lib/server/models/AddUser';
import PostModel from '@/lib/server/models/PostModel';
import BookmarkModel from '@/lib/server/models/BookmarkModel';
import NotificationModel from '@/lib/server/models/NotificationModel';
import ChatRequest from '@/lib/server/models/ChatRequestModel';
import Conversation from '@/lib/server/models/ConversationModel';
import Message from '@/lib/server/models/MessageModel';

const makeOtp = () => String(Math.floor(100000 + Math.random() * 900000));
const hashOtp = (otp) => crypto.createHash('sha256').update(String(otp)).digest('hex');
const emailRegex = (email) => ({ email: { $regex: new RegExp('^' + String(email).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') } });

function getPath(req) {
  const url = new URL(req.url);
  // /api/...
  return url.pathname.replace(/^\/api\/?/, '').replace(/\/$/, '');
}

async function readBody(req) {
  try { return await req.json(); } catch { return {}; }
}

function ownPostsFilter(user) {
  return { $or: [{ authorId: user._id }, { author: user.username }] };
}

function canManagePost(post, user) {
  if (!post || !user) return false;
  if (post.authorId && post.authorId.toString() === user._id.toString()) return true;
  return post.author === user.username;
}

function normalizePostPayload(body = {}) {
  const title = body.title?.trim();
  const desc = body.desc ?? '';
  const img = body.img?.trim() || '';
  const category = body.category?.trim() || 'General';
  const excerpt = body.excerpt?.trim() || '';
  const slug = body.slug?.trim() || '';
  const status = body.status || 'published';
  const scheduledAt = body.scheduledAt ? new Date(body.scheduledAt) : null;
  const tags = Array.isArray(body.tags)
    ? body.tags
    : typeof body.tags === 'string'
      ? body.tags.split(',').map((t) => t.trim()).filter(Boolean)
      : [];
  return { title, desc, img, category, excerpt, slug, status, scheduledAt, tags };
}

async function requireAuth(req) {
  const user = await getAuthUser(req);
  if (!user) return { error: json({ success: false, message: 'Authentication required' }, 401) };
  return { user };
}

async function requireAdmin(req) {
  const auth = await requireAuth(req);
  if (auth.error) return auth;
  if (auth.user.role !== 'admin') return { error: json({ success: false, message: 'Admin access required' }, 403) };
  return auth;
}

async function handle(req, method) {
  await connectDB();
  const url = new URL(req.url);
  const path = getPath(req);
  const body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) ? await readBody(req) : {};
  const qp = Object.fromEntries(url.searchParams.entries());

  // AUTH
  if (path === 'auth/login' && method === 'POST') {
    const { username, email, password } = body;
    const identifier = String(username || email || '').trim();
    if (!identifier || !password) return json({ success: false, message: 'Username/email and password are required' }, 400);
    const user = await UserModel.findOne({
      $or: [{ username: identifier }, emailRegex(identifier)],
    }).select('+password');
    if (!user || !(await user.comparePassword(password))) return json({ success: false, message: 'Invalid username/email or password' }, 401);
    if (user.isActive === false) return json({ success: false, message: 'Account is disabled' }, 403);
    return json({ success: true, message: 'Login successful', token: signToken(user), user: safeUser(user) });
  }

  if (path === 'auth/register' && method === 'POST') {
    const { username, email, password, DOB } = body;
    if (!username || !email || !password || !DOB) return json({ success: false, message: 'All fields are required' }, 400);
    const existingUser = await UserModel.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      let message = 'User already exists';
      if (existingUser.username === username) message = 'Username already exists';
      if (existingUser.email === email) message = 'Email already exists';
      if (existingUser.username === username && existingUser.email === email) message = 'Both username and email already exist';
      return json({ success: false, message }, 400);
    }
    const user = await new UserModel({ username, email, password, DOB }).save();
    return json({ success: true, token: signToken(user), user: safeUser(user) }, 201);
  }

  if (path === 'auth/forgot-password/send-otp' && method === 'POST') {
    const { email } = body;
    if (!email) return json({ success: false, message: 'Email is required' }, 400);
    const user = await UserModel.findOne(emailRegex(email)).select('+emailOtp +emailOtpExpires email username');
    if (!user) return json({ success: false, message: 'No account found with this email' }, 404);
    const otp = makeOtp();
    user.emailOtp = hashOtp(otp);
    user.emailOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
    try {
      const mail = await sendNotificationEmail({
        to: user.email,
        subject: 'Password reset OTP',
        text: `Hi ${user.username},\n\nYour password reset OTP is: ${otp}\nThis OTP expires in 10 minutes.\n\nIf you did not request this, you can ignore this email.`,
      });
      if (mail?.skipped) {
        return json({ success: false, message: mail.reason === 'smtp-not-configured' ? 'Email service is not configured. Please contact support.' : 'Failed to send OTP email.' }, 500);
      }
    } catch {
      return json({ success: false, message: 'Failed to send OTP email. Please try again.' }, 500);
    }
    return json({ success: true, message: 'OTP sent to your email.' });
  }

  if (path === 'auth/forgot-password/reset' && method === 'POST') {
    const { email, otp, newPassword, confirmPassword } = body;
    if (!email || !otp || !newPassword || !confirmPassword) return json({ success: false, message: 'Email, OTP, new password and confirm password are required' }, 400);
    if (String(newPassword).trim().length < 4) return json({ success: false, message: 'New password must be at least 4 characters' }, 400);
    if (newPassword !== confirmPassword) return json({ success: false, message: 'New password and confirm password do not match' }, 400);
    const user = await UserModel.findOne(emailRegex(email)).select('+password +emailOtp +emailOtpExpires email username');
    if (!user) return json({ success: false, message: 'No account found with this email' }, 404);
    if (!user.emailOtp || !user.emailOtpExpires) return json({ success: false, message: 'No OTP found. Please request a new one.' }, 400);
    if (user.emailOtpExpires.getTime() < Date.now()) return json({ success: false, message: 'OTP has expired. Please request a new one.' }, 400);
    if (user.emailOtp !== hashOtp(String(otp).trim())) return json({ success: false, message: 'Invalid OTP' }, 400);
    user.password = String(newPassword);
    user.emailOtp = undefined;
    user.emailOtpExpires = undefined;
    await user.save();
    return json({ success: true, message: 'Password reset successful. You can now log in.' });
  }

  // Legacy compatibility: old "change password with old password" flow.
  if (path === 'auth/forgot-password' && method === 'POST') {
    const { email, oldPassword, newPassword, confirmPassword } = body;
    if (!email || !oldPassword || !newPassword || !confirmPassword) return json({ success: false, message: 'Email, old password, new password and confirm password are required' }, 400);
    if (String(newPassword).trim().length < 4) return json({ success: false, message: 'New password must be at least 4 characters' }, 400);
    if (newPassword !== confirmPassword) return json({ success: false, message: 'New password and confirm password do not match' }, 400);
    const user = await UserModel.findOne(emailRegex(email)).select('+password email username');
    if (!user) return json({ success: false, message: 'User not found' }, 404);
    const ok = await user.comparePassword(String(oldPassword));
    if (!ok) return json({ success: false, message: 'Old password is incorrect' }, 400);
    user.password = String(newPassword);
    await user.save();
    return json({ success: true, message: 'Password updated successfully. You can now log in.' });
  }

  if (path === 'auth/send-verification-otp' && method === 'POST') {
    const { email } = body;
    if (!email) return json({ success: false, message: 'Email is required' }, 400);
    const user = await UserModel.findOne(emailRegex(email)).select('+emailOtp +emailOtpExpires email username emailVerified');
    if (!user) return json({ success: false, message: 'User not found' }, 404);
    if (user.emailVerified) return json({ success: true, message: 'Email is already verified.' });
    const otp = makeOtp();
    user.emailOtp = hashOtp(otp);
    user.emailOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
    try {
      const mail = await sendNotificationEmail({ to: user.email, subject: 'Verify your email', text: `Hi ${user.username},\n\nYour email verification OTP is: ${otp}\nThis OTP expires in 10 minutes.` });
      if (mail?.skipped) {
        return json({ success: false, message: mail.reason === 'smtp-not-configured' ? 'Email service is not configured. Please contact support.' : 'Failed to send verification email.' }, 500);
      }
    } catch {
      return json({ success: false, message: 'Failed to send verification email. Please try again.' }, 500);
    }
    return json({ success: true, message: 'Verification OTP sent to your email.' });
  }

  if (path === 'auth/verify-email' && method === 'POST') {
    const { email, otp } = body;
    if (!email || !otp) return json({ success: false, message: 'Email and OTP are required' }, 400);
    const user = await UserModel.findOne(emailRegex(email)).select('+emailOtp +emailOtpExpires email username emailVerified');
    if (!user) return json({ success: false, message: 'User not found' }, 404);
    if (user.emailVerified) return json({ success: true, message: 'Email already verified.' });
    if (!user.emailOtp || !user.emailOtpExpires) return json({ success: false, message: 'No OTP found. Please request a new one.' }, 400);
    if (user.emailOtpExpires.getTime() < Date.now()) return json({ success: false, message: 'OTP has expired. Please request a new one.' }, 400);
    if (user.emailOtp !== hashOtp(otp)) return json({ success: false, message: 'Invalid OTP' }, 400);
    user.emailVerified = true;
    user.emailOtp = undefined;
    user.emailOtpExpires = undefined;
    await user.save();
    return json({ success: true, message: 'Email verified successfully.' });
  }

  // Legacy auth
  if (path === 'checkUser' && method === 'POST') {
    const { username, password } = body;
    const user = await UserModel.findOne({ username }).select('+password');
    if (!user || !(await user.comparePassword(password))) return json({ success: false, message: 'Invalid username or password' }, 401);
    return json({ success: true, message: 'Login successful', token: signToken(user), user: safeUser(user) });
  }
  if (path === 'addUser' && method === 'POST') {
    const { username, email, password, DOB } = body;
    const existingUser = await UserModel.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      let message = 'User already exists';
      if (existingUser.username === username) message = 'Username already exists';
      if (existingUser.email === email) message = 'Email already exists';
      if (existingUser.username === username && existingUser.email === email) message = 'Both username and email already exist';
      return json({ success: false, message }, 400);
    }
    const saveuser = await new UserModel({ username, email, password, DOB }).save();
    return json({ success: true, data: saveuser, token: signToken(saveuser), user: safeUser(saveuser) });
  }
  if (path === 'getUser' && method === 'GET') {
    const { username } = qp;
    if (!username) return json({ message: 'Username is required' }, 400);
    const user = await UserModel.findOne({ username });
    if (!user) return json({ message: 'User not found' }, 404);
    return json({ username: user.username, email: user.email, DOB: user.DOB, role: user.role || 'user' });
  }
  if (path === 'updateUser' && method === 'POST') {
    const { username, email, DOB, password } = body;
    if (!username || !email) return json({ message: 'Username and email are required' }, 400);
    const updateData = { email, DOB };
    if (password) updateData.password = await bcrypt.hash(password, 10);
    const updateResult = await UserModel.updateOne({ username }, { $set: updateData });
    if (updateResult.modifiedCount > 0 || updateResult.matchedCount > 0) return json({ message: 'User updated successfully' });
    return json({ message: 'User not found or no changes made' }, 404);
  }
  if (path === 'updatePassword' && method === 'POST') {
    const { username, password } = body;
    if (!username || !password) return json({ message: 'Username and password are required' }, 400);
    if (password.trim() === '') return json({ message: 'Password cannot be empty' }, 400);
    const hashedPassword = await bcrypt.hash(password, 10);
    const updateResult = await UserModel.findOneAndUpdate({ username }, { password: hashedPassword }, { new: true });
    if (!updateResult) return json({ message: 'User not found' }, 404);
    return json({ message: 'Password updated successfully' });
  }

  // USERS ME
  if (path === 'users/me' && method === 'GET') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    return json({ success: true, user: safeUser(auth.user) });
  }
  if (path === 'users/me' && method === 'PUT') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const { email, DOB, dob, avatar } = body;
    const nextEmail = email?.trim();
    const nextDob = DOB || dob;
    const update = { DOB: nextDob || auth.user.DOB };
    if (nextEmail) {
      const existing = await UserModel.findOne({ email: nextEmail, _id: { $ne: auth.user._id } });
      if (existing) return json({ success: false, message: 'Email already exists' }, 400);
      update.email = nextEmail;
    }
    if (typeof avatar === 'string') {
      if (avatar.length > 2_000_000) return json({ success: false, message: 'Profile image is too large. Please use an image under 1.5MB.' }, 400);
      update.avatar = avatar;
    }
    const updated = await UserModel.findByIdAndUpdate(auth.user._id, { $set: update }, { new: true });
    return json({ success: true, message: 'Profile updated successfully', user: safeUser(updated) });
  }
  if (path === 'users/me/password' && method === 'POST') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const { password } = body;
    if (!password || !password.trim()) return json({ success: false, message: 'Password cannot be empty' }, 400);
    const hashedPassword = await bcrypt.hash(password, 10);
    await UserModel.findByIdAndUpdate(auth.user._id, { password: hashedPassword });
    return json({ success: true, message: 'Password updated successfully' });
  }

  // POSTS list/create
  if (path === 'posts' && method === 'GET') {
    const page = parseInt(qp.page) || 1;
    const category = qp.category;
    const limit = parseInt(qp.limit) || 6;
    const skip = (page - 1) * limit;
    const filter = { $and: [{ $or: [{ status: 'published' }, { status: { $exists: false } }] }] };
    if (category && category !== 'All') filter.$and.push({ category });
    await PostModel.updateMany({ status: 'scheduled', scheduledAt: { $ne: null, $lte: new Date() } }, { $set: { status: 'published' } });
    const [posts, totalPosts] = await Promise.all([
      PostModel.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit),
      PostModel.countDocuments(filter),
    ]);
    return json({ posts, totalPages: Math.ceil(totalPosts / limit) || 1, currentPage: page });
  }
  if (path === 'posts' && method === 'POST') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const payload = normalizePostPayload(body);
    const date = body.date || new Date().toISOString().split('T')[0];
    if (!payload.title || !payload.desc || !payload.category) return json({ success: false, message: 'Title, content, and category are required' }, 400);
    if (payload.status === 'published' && !payload.img) return json({ success: false, message: 'Featured image is required for published posts' }, 400);
    const post = await new PostModel({ ...payload, img: payload.img || '', author: auth.user.username, authorId: auth.user._id, date }).save();
    try {
      const action = payload.status === 'draft' ? 'saved as draft' : payload.status === 'scheduled' ? 'scheduled' : 'published';
      await notifyUser({ userId: auth.user._id, email: auth.user.email, type: 'post_created', title: `Post ${action}`, message: `Your post "${post.title}" was ${action}.`, link: `/post/${post._id}`, meta: { postId: post._id, status: post.status } });
    } catch (e) { console.error('notify create post failed', e.message); }
    return json({ success: true, post }, 201);
  }

  if (path === 'addpost' && method === 'POST') {
    const authUser = await getAuthUser(req);
    const payload = normalizePostPayload(body);
    const author = authUser?.username || body.author;
    const date = body.date || new Date().toISOString().split('T')[0];
    if (!payload.title || !payload.desc || !author || !date || !payload.category) return json({ success: false, message: 'All fields are required' }, 400);
    if (!payload.img) return json({ success: false, message: 'Featured image is required' }, 400);
    const savedPost = await new PostModel({ ...payload, author, authorId: authUser?._id || undefined, date, commands: body.commands || [] }).save();
    if (authUser) {
      try { const action = payload.status === 'draft' ? 'saved as draft' : payload.status === 'scheduled' ? 'scheduled' : 'published'; await notifyUser({ userId: authUser._id, email: authUser.email, type: 'post_created', title: `Post ${action}`, message: `Your post "${savedPost.title}" was ${action}.`, link: `/post/${savedPost._id}`, meta: { postId: savedPost._id, status: savedPost.status } }); } catch (e) { console.error(e.message); }
    }
    return json({ success: true, data: savedPost, post: savedPost });
  }

  // single post routes
  const postMatch = path.match(/^post\/([^/]+)$/);
  if (postMatch && method === 'GET') {
    const id = postMatch[1];
    const post = await PostModel.findById(id);
    if (!post) return json({ success: false, message: 'Post not found' }, 404);
    const authUser = await getAuthUser(req);
    const viewer = authUser?.username || qp.userId;
    const isOwner = canManagePost(post, authUser) || (viewer && viewer === post.author);
    const isPublished = !post.status || post.status === 'published';
    if (!isPublished && !isOwner) return json({ success: false, message: 'Post not found' }, 404);
    if (viewer && viewer !== 'anonymous' && !post.viewedBy.includes(viewer)) {
      post.viewedBy.push(viewer); post.views = post.viewedBy.length; await post.save();
    }
    let isBookmarked = false; let isLiked = false;
    if (authUser) {
      const bookmark = await BookmarkModel.findOne({ userId: authUser._id, postId: post._id }).select('_id').lean();
      isBookmarked = !!bookmark;
      isLiked = Array.isArray(post.likedBy) && post.likedBy.includes(authUser.username);
    }
    return json({ ...post.toObject(), isBookmarked, isLiked, likesCount: Array.isArray(post.likedBy) ? post.likedBy.length : (post.likes || 0) });
  }

  const postsIdMatch = path.match(/^posts\/([^/]+)$/);
  if (postsIdMatch && method === 'PUT') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const post = await PostModel.findById(postsIdMatch[1]);
    if (!post) return json({ success: false, message: 'Post not found' }, 404);
    if (!canManagePost(post, auth.user)) return json({ success: false, message: 'You do not have permission to edit this post' }, 403);
    const payload = normalizePostPayload(body);
    if (!payload.title || !payload.desc) return json({ success: false, message: 'Title and content are required' }, 400);
    Object.assign(post, { title: payload.title, desc: payload.desc, img: payload.img || post.img, category: payload.category || post.category, excerpt: payload.excerpt, slug: payload.slug || post.slug, tags: payload.tags, status: payload.status || post.status, scheduledAt: payload.scheduledAt });
    await post.save();
    try { const action = post.status === 'draft' ? 'updated (draft)' : post.status === 'scheduled' ? 'updated (scheduled)' : 'updated'; await notifyUser({ userId: auth.user._id, email: auth.user.email, type: 'post_updated', title: 'Post updated', message: `Your post "${post.title}" was ${action}.`, link: `/post/${post._id}`, meta: { postId: post._id, status: post.status } }); } catch (e) { console.error(e.message); }
    return json({ success: true, message: 'Post updated successfully', post });
  }
  if (postsIdMatch && method === 'DELETE') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const post = await PostModel.findById(postsIdMatch[1]);
    if (!post) return json({ success: false, message: 'Post not found' }, 404);
    if (!canManagePost(post, auth.user)) return json({ success: false, message: 'You do not have permission to delete this post' }, 403);
    const title = post.title; const postId = post._id;
    await post.deleteOne();
    try { await notifyUser({ userId: auth.user._id, email: auth.user.email, type: 'post_deleted', title: 'Post deleted', message: `Your post "${title}" was deleted.`, link: '/dashboard/posts', meta: { postId } }); } catch (e) { console.error(e.message); }
    return json({ success: true, message: 'Post deleted successfully' });
  }

  const publishMatch = path.match(/^posts\/([^/]+)\/publish$/);
  if (publishMatch && method === 'PATCH') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const post = await PostModel.findById(publishMatch[1]);
    if (!post) return json({ success: false, message: 'Post not found' }, 404);
    if (!canManagePost(post, auth.user)) return json({ success: false, message: 'You do not have permission to update this post' }, 403);
    post.status = body.status === 'draft' ? 'draft' : 'published';
    await post.save();
    try { const action = post.status === 'draft' ? 'moved to draft' : 'published'; await notifyUser({ userId: auth.user._id, email: auth.user.email, type: 'post_status_changed', title: `Post ${action}`, message: `Your post "${post.title}" was ${action}.`, link: `/post/${post._id}`, meta: { postId: post._id, status: post.status } }); } catch (e) { console.error(e.message); }
    return json({ success: true, post });
  }

  const likeMatch = path.match(/^posts\/([^/]+)\/like$/);
  if (likeMatch && method === 'POST') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const post = await PostModel.findById(likeMatch[1]);
    if (!post) return json({ success: false, message: 'Post not found' }, 404);
    const username = auth.user.username;
    post.likedBy = Array.isArray(post.likedBy) ? post.likedBy : [];
    const idx = post.likedBy.indexOf(username);
    let liked;
    if (idx >= 0) { post.likedBy.splice(idx, 1); liked = false; } else { post.likedBy.push(username); liked = true; }
    post.likes = post.likedBy.length;
    await post.save();
    let ownerId = post.authorId?.toString?.();
    let ownerEmail;
    if (!ownerId && post.author) { const owner = await UserModel.findOne({ username: post.author }).select('_id email').lean(); if (owner) { ownerId = owner._id.toString(); ownerEmail = owner.email; } }
    if (liked && ownerId && ownerId !== String(auth.user._id)) {
      try { await notifyUser({ userId: ownerId, email: ownerEmail, type: 'post_liked', title: 'Someone liked your post', message: `${username} liked your post "${post.title}".`, link: `/post/${post._id}`, meta: { postId: post._id, likedBy: username } }); } catch (e) { console.error(e.message); }
    }
    return json({ success: true, liked, likesCount: post.likes });
  }

  const relatedMatch = path.match(/^posts\/([^/]+)\/related$/);
  if (relatedMatch && method === 'GET') {
    const post = await PostModel.findById(relatedMatch[1]).select('category _id').lean();
    if (!post) return json({ success: false, message: 'Post not found' }, 404);
    const related = await PostModel.find({ _id: { $ne: post._id }, category: post.category, $or: [{ status: 'published' }, { status: { $exists: false } }] }).sort({ createdAt: -1, _id: -1 }).limit(3).select('title img category author date views excerpt desc createdAt').lean();
    return json({ success: true, posts: related });
  }

  const bookmarkMatch = path.match(/^posts\/([^/]+)\/bookmark$/);
  if (bookmarkMatch) {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const postId = bookmarkMatch[1];
    if (method === 'POST') {
      const post = await PostModel.findById(postId);
      if (!post) return json({ success: false, message: 'Post not found' }, 404);
      await BookmarkModel.updateOne({ userId: auth.user._id, postId: post._id }, { $setOnInsert: { userId: auth.user._id, postId: post._id } }, { upsert: true });
      return json({ success: true, message: 'Post saved' });
    }
    if (method === 'DELETE') {
      await BookmarkModel.deleteOne({ userId: auth.user._id, postId });
      return json({ success: true, message: 'Bookmark removed' });
    }
    if (method === 'GET') {
      const bookmark = await BookmarkModel.findOne({ userId: auth.user._id, postId });
      return json({ success: true, saved: !!bookmark });
    }
  }

  // legacy post endpoints
  if (path === 'updatePost' && method === 'POST') {
    const { id, title, desc, img, category } = body;
    if (!id || !title || !desc) return json({ message: 'Required fields are missing' }, 400);
    const post = await PostModel.findById(id);
    if (!post) return json({ message: 'Post not found' }, 404);
    const authUser = await getAuthUser(req);
    if (authUser) {
      if (!canManagePost(post, authUser)) return json({ message: 'You do not have permission to edit this post' }, 403);
    } else if (body.author && body.author !== post.author) {
      return json({ message: 'You do not have permission to edit this post' }, 403);
    }
    post.title = title; post.desc = desc; if (img) post.img = img; if (category) post.category = category;
    await post.save();
    return json({ message: 'Post updated successfully', post });
  }
  const legacyDeleteMatch = path.match(/^delete\/([^/]+)$/);
  if (legacyDeleteMatch && method === 'DELETE') {
    const post = await PostModel.findById(legacyDeleteMatch[1]);
    if (!post) return json({ message: 'Post not found' }, 404);
    const authUser = await getAuthUser(req);
    if (!authUser || !canManagePost(post, authUser)) return json({ message: 'Authentication required' }, 401);
    await post.deleteOne();
    return json({ message: 'Post deleted successfully' });
  }

  // userPost legacy
  if (path === 'userPost' && method === 'GET') {
    const { username } = qp;
    if (!username) return json({ message: 'Username is required' }, 400);
    const userPosts = await PostModel.find({ author: username }).sort({ createdAt: -1, _id: -1 });
    return NextResponse.json(userPosts);
  }

  // Comments
  if (path === 'addCommand' && method === 'POST') {
    const { postId, command } = body;
    const authUser = await getAuthUser(req);
    const username = authUser?.username || body.username;
    if (!postId || !username || !command) return json({ success: false, message: 'Post ID, username, and comment are required' }, 400);
    const post = await PostModel.findById(postId);
    if (!post) return json({ success: false, message: 'Post not found' }, 404);
    if (!Array.isArray(post.commands)) post.commands = [];
    const entry = { username, command: String(command).trim(), createdAt: new Date() };
    post.commands.push(entry);
    await post.save();
    const commenterId = authUser?._id?.toString?.();
    let ownerId = post.authorId?.toString?.();
    let ownerEmail;
    if (!ownerId && post.author) { const owner = await UserModel.findOne({ username: post.author }).select('_id email').lean(); if (owner) { ownerId = owner._id.toString(); ownerEmail = owner.email; } }
    if (ownerId && commenterId !== ownerId) {
      try { await notifyUser({ userId: ownerId, email: ownerEmail, type: 'post_commented', title: 'New comment on your post', message: `${username} commented on your post "${post.title}": "${String(command).trim().slice(0, 120)}"`, link: `/post/${post._id}`, meta: { postId: post._id, commentedBy: username } }); } catch (e) { console.error(e.message); }
    }
    return json({ success: true, message: 'Comment added successfully', data: post.commands.at(-1) });
  }
  if (path === 'updateCommand' && method === 'PUT') {
    const { id, command } = body;
    const rawIndex = body.commandIndex ?? body.index;
    const authUser = await getAuthUser(req);
    const username = authUser?.username || body.username;
    if (!id || !command || (username === undefined && rawIndex === undefined)) return json({ message: 'All fields are required' }, 400);
    if (String(command).trim() === '') return json({ message: 'Comment cannot be empty' }, 400);
    const post = await PostModel.findById(id);
    if (!post) return json({ message: 'Post not found' }, 404);
    if (!Array.isArray(post.commands)) post.commands = [];
    const idx = rawIndex !== undefined ? Number(rawIndex) : post.commands.findIndex((c) => c.username === username);
    if (Number.isNaN(idx) || idx < 0 || idx >= post.commands.length) return json({ message: 'Comment not found' }, 404);
    const target = post.commands[idx];
    const isCommentOwner = username && target.username === username;
    const isPostOwner = authUser && ((post.authorId && post.authorId.toString() === authUser._id.toString()) || post.author === authUser.username);
    if (authUser) { if (!isCommentOwner && !isPostOwner) return json({ message: 'You do not have permission to edit this comment' }, 403); }
    else if (username && target.username !== username) return json({ message: 'You do not have permission to edit this comment' }, 403);
    post.commands[idx].command = String(command).trim();
    post.markModified('commands');
    await post.save();
    return json({ message: 'Comment updated successfully' });
  }
  if (path === 'deleteCommand' && method === 'DELETE') {
    const { id, username: bodyUsername, command, commandIndex } = body;
    const authUser = await getAuthUser(req);
    const username = authUser?.username || bodyUsername;
    if (!id || (commandIndex === undefined && (!username || !command))) return json({ message: 'All fields are required' }, 400);
    const post = await PostModel.findById(id);
    if (!post) return json({ message: 'Post not found' }, 404);
    if (!Array.isArray(post.commands)) post.commands = [];
    const idx = commandIndex !== undefined ? Number(commandIndex) : post.commands.findIndex((c) => c.username === username && c.command === command);
    if (idx < 0 || idx >= post.commands.length) return json({ message: 'Comment not found' }, 404);
    const target = post.commands[idx];
    const isCommentOwner = username && target.username === username;
    const isPostOwner = authUser && ((post.authorId && post.authorId.toString() === authUser._id.toString()) || post.author === authUser.username);
    if (authUser) { if (!isCommentOwner && !isPostOwner) return json({ message: 'You do not have permission to delete this comment' }, 403); }
    else if (username && target.username !== username) return json({ message: 'You do not have permission to delete this comment' }, 403);
    post.commands.splice(idx, 1);
    post.markModified('commands');
    await post.save();
    return json({ message: 'Comment deleted successfully' });
  }

  // Dashboard / me
  if (path === 'dashboard/overview' && method === 'GET') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const posts = await PostModel.find(ownPostsFilter(auth.user)).sort({ createdAt: -1, _id: -1 });
    const totalPublished = posts.filter((p) => p.status === 'published').length;
    const totalDrafts = posts.filter((p) => p.status === 'draft').length;
    const totalScheduled = posts.filter((p) => p.status === 'scheduled').length;
    const totalViews = posts.reduce((sum, p) => sum + (Number(p.views) || 0), 0);
    const totalLikes = posts.reduce((sum, p) => sum + (Number(p.likes) || 0), 0);
    const totalComments = posts.reduce((sum, p) => sum + (Array.isArray(p.commands) ? p.commands.length : 0), 0);
    const recentPosts = posts.slice(0, 5);
    const popularPosts = [...posts].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);
    const byDate = {};
    for (const p of posts) { const key = (p.date || (p.createdAt ? new Date(p.createdAt).toISOString().slice(0, 10) : '')).slice(0, 10); if (!key) continue; byDate[key] = (byDate[key] || 0) + (Number(p.views) || 0); }
    const viewsByDay = Object.entries(byDate).sort(([a], [b]) => a.localeCompare(b)).slice(-14).map(([date, views]) => ({ date, views }));
    return json({ success: true, stats: { totalPublished, totalDrafts, totalScheduled, totalViews, totalLikes, totalComments }, recentPosts, popularPosts, viewsByDay });
  }

  if (path === 'users/me/posts' && method === 'GET') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const { status, category, q, sort = 'newest' } = qp;
    const filter = ownPostsFilter(auth.user);
    if (status && status !== 'all') filter.status = status;
    if (category && category !== 'all') filter.category = category;
    if (q) filter.title = { $regex: q, $options: 'i' };
    const sortMap = { newest: { createdAt: -1, _id: -1 }, oldest: { createdAt: 1, _id: 1 }, views: { views: -1, createdAt: -1 }, title: { title: 1 } };
    const posts = await PostModel.find(filter).sort(sortMap[sort] || sortMap.newest);
    return json({ success: true, posts });
  }

  if (path === 'users/me/analytics' && method === 'GET') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const posts = await PostModel.find(ownPostsFilter(auth.user)).sort({ createdAt: -1, _id: -1 });
    const totalViews = posts.reduce((sum, p) => sum + (Number(p.views) || 0), 0);
    const totalLikes = posts.reduce((sum, p) => sum + (Number(p.likes) || 0), 0);
    const totalComments = posts.reduce((sum, p) => sum + (Array.isArray(p.commands) ? p.commands.length : 0), 0);
    const uniqueVisitors = posts.reduce((sum, p) => sum + (Array.isArray(p.viewedBy) ? p.viewedBy.length : 0), 0);
    const byMonth = {};
    for (const p of posts) {
      const d = p.createdAt ? new Date(p.createdAt) : (p.date ? new Date(p.date) : null);
      if (!d || Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!byMonth[key]) byMonth[key] = { month: key, views: 0, likes: 0, comments: 0, posts: 0 };
      byMonth[key].views += Number(p.views) || 0; byMonth[key].likes += Number(p.likes) || 0; byMonth[key].comments += Array.isArray(p.commands) ? p.commands.length : 0; byMonth[key].posts += 1;
    }
    const monthly = Object.values(byMonth).sort((a, b) => a.month.localeCompare(b.month)).slice(-12);
    const topPosts = [...posts].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 10).map((p) => ({ id: p._id, title: p.title, views: p.views || 0, likes: p.likes || 0, comments: Array.isArray(p.commands) ? p.commands.length : 0, status: p.status, date: p.date }));
    return json({ success: true, totals: { totalViews, uniqueVisitors, totalLikes, totalComments, totalPosts: posts.length }, monthly, topPosts });
  }

  if (path === 'users/me/comments' && method === 'GET') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const posts = await PostModel.find(ownPostsFilter(auth.user)).sort({ createdAt: -1, _id: -1 });
    const comments = [];
    for (const post of posts) for (const c of (post.commands || [])) comments.push({ postId: post._id, postTitle: post.title, username: c.username, command: c.command, createdAt: c.createdAt || post.createdAt || null });
    comments.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return json({ success: true, comments });
  }
  if (path === 'users/me/comments' && method === 'DELETE') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const { postId, username, command, createdAt } = body;
    if (!postId || !username || !command) return json({ success: false, message: 'postId, username and command are required' }, 400);
    const post = await PostModel.findById(postId);
    if (!post) return json({ success: false, message: 'Post not found' }, 404);
    const isOwner = (post.authorId && post.authorId.toString() === auth.user._id.toString()) || post.author === auth.user.username;
    if (!isOwner) return json({ success: false, message: 'Not allowed' }, 403);
    const before = post.commands.length;
    post.commands = post.commands.filter((c) => { const same = c.username === username && c.command === command; if (!same) return true; if (createdAt) return String(new Date(c.createdAt).getTime()) !== String(new Date(createdAt).getTime()); return false; });
    if (post.commands.length === before) { const idx = post.commands.findIndex((c) => c.username === username && c.command === command); if (idx >= 0) post.commands.splice(idx, 1); }
    post.markModified('commands');
    await post.save();
    return json({ success: true, message: 'Comment deleted' });
  }

  if (path === 'users/me/bookmarks' && method === 'GET') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const bookmarks = await BookmarkModel.find({ userId: auth.user._id }).sort({ createdAt: -1 });
    const postIds = bookmarks.map((b) => b.postId);
    const posts = await PostModel.find({ _id: { $in: postIds }, status: 'published' });
    const map = new Map(posts.map((p) => [p._id.toString(), p]));
    const result = bookmarks.map((b) => map.get(b.postId.toString())).filter(Boolean);
    return json({ success: true, posts: result });
  }

  if (path === 'users/me/notifications' && method === 'GET') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const notifications = await NotificationModel.find({ userId: auth.user._id }).sort({ createdAt: -1 }).limit(100).lean();
    const unreadCount = await NotificationModel.countDocuments({ userId: auth.user._id, isRead: false });
    return json({ success: true, notifications, unreadCount });
  }
  const notifReadMatch = path.match(/^users\/me\/notifications\/([^/]+)\/read$/);
  if (notifReadMatch && method === 'PATCH') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    await NotificationModel.updateOne({ _id: notifReadMatch[1], userId: auth.user._id }, { $set: { isRead: true } });
    return json({ success: true });
  }
  if (path === 'users/me/notifications/read-all' && method === 'PATCH') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    await NotificationModel.updateMany({ userId: auth.user._id, isRead: false }, { $set: { isRead: true } });
    return json({ success: true });
  }

  // Categories (simple: derive from posts)
  if (path === 'Categories' && method === 'GET') {
    const cats = await PostModel.distinct('category');
    return json({ categories: cats.filter(Boolean).sort() });
  }

  // ADMIN
  if (path === 'admin/stats' && method === 'GET') {
    const auth = await requireAdmin(req); if (auth.error) return auth.error;
    const [usersCount, postsCount, publishedCount, draftCount, scheduledCount, posts, users] = await Promise.all([
      UserModel.countDocuments(), PostModel.countDocuments(),
      PostModel.countDocuments({ $or: [{ status: 'published' }, { status: { $exists: false } }] }),
      PostModel.countDocuments({ status: 'draft' }), PostModel.countDocuments({ status: 'scheduled' }),
      PostModel.find({}, 'title author authorId views likes commands status category createdAt date').lean(),
      UserModel.find({}, 'username createdAt role isActive').lean(),
    ]);
    const totalViews = posts.reduce((s, p) => s + (Number(p.views) || 0), 0);
    const totalLikes = posts.reduce((s, p) => s + (Number(p.likes) || 0), 0);
    const totalComments = posts.reduce((s, p) => s + (Array.isArray(p.commands) ? p.commands.length : 0), 0);

    const byMonth = {};
    for (const p of posts) {
      const d = p.createdAt ? new Date(p.createdAt) : (p.date ? new Date(p.date) : null);
      if (!d || Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      if (!byMonth[key]) byMonth[key] = { month:key, posts:0, views:0, likes:0, comments:0 };
      byMonth[key].posts += 1;
      byMonth[key].views += Number(p.views)||0;
      byMonth[key].likes += Number(p.likes)||0;
      byMonth[key].comments += Array.isArray(p.commands) ? p.commands.length : 0;
    }
    const monthly = Object.values(byMonth).sort((a,b)=>a.month.localeCompare(b.month)).slice(-6);

    const byAuthorMap = {};
    for (const p of posts) {
      const name = p.author || 'Unknown';
      if (!byAuthorMap[name]) byAuthorMap[name] = { author:name, posts:0, views:0, likes:0, comments:0 };
      byAuthorMap[name].posts += 1;
      byAuthorMap[name].views += Number(p.views)||0;
      byAuthorMap[name].likes += Number(p.likes)||0;
      byAuthorMap[name].comments += Array.isArray(p.commands) ? p.commands.length : 0;
    }
    const byAuthor = Object.values(byAuthorMap).sort((a,b)=>b.posts-a.posts || b.views-a.views).slice(-10);

    const byCategoryMap = {};
    for (const p of posts) {
      const c = p.category || 'Uncategorized';
      byCategoryMap[c] = (byCategoryMap[c] || 0) + 1;
    }
    const byCategory = Object.entries(byCategoryMap).map(([category,count])=>({category,count})).sort((a,b)=>b.count-a.count);

    const topPosts = [...posts].sort((a,b)=>(Number(b.views)||0)-(Number(a.views)||0)).slice(0,8).map(p=>({
      id:String(p._id), title:p.title, author:p.author||'Unknown', views:Number(p.views)||0, likes:Number(p.likes)||0, comments:Array.isArray(p.commands)?p.commands.length:0, status:p.status||'published', category:p.category||'-'
    }));

    const recentUsers = [...users].sort((a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0)).slice(0,6).map(u=>({
      username:u.username, role:u.role||'user', isActive:u.isActive!==false, createdAt:u.createdAt
    }));

    return json({ success: true, stats: { usersCount, postsCount, publishedCount, draftCount, scheduledCount, totalViews, totalLikes, totalComments }, monthly, byAuthor, byCategory, topPosts, recentUsers });
  }
  if (path === 'admin/users' && method === 'GET') {
    const auth = await requireAdmin(req); if (auth.error) return auth.error;
    const users = await UserModel.find().select('username email DOB role isActive createdAt').sort({ createdAt: -1 }).lean();
    return json({ success: true, users });
  }
  if (path === 'admin/posts' && method === 'GET') {
    const auth = await requireAdmin(req); if (auth.error) return auth.error;
    const posts = await PostModel.find().sort({ createdAt: -1, _id: -1 }).lean();
    return json({ success: true, posts });
  }
  if (path === 'admin/comments' && method === 'GET') {
    const auth = await requireAdmin(req); if (auth.error) return auth.error;
    const posts = await PostModel.find({}, 'title author commands').sort({ createdAt: -1 }).lean();
    const comments = [];
    for (const post of posts) for (const c of (post.commands || [])) comments.push({ postId: post._id, postTitle: post.title, postAuthor: post.author, username: c.username, command: c.command, createdAt: c.createdAt || null });
    comments.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return json({ success: true, comments });
  }
  const adminUserRole = path.match(/^admin\/users\/([^/]+)\/role$/);
  if (adminUserRole && method === 'PATCH') {
    const auth = await requireAdmin(req); if (auth.error) return auth.error;
    const { role } = body;
    if (!['user', 'admin'].includes(role)) return json({ success: false, message: 'Invalid role' }, 400);
    if (String(adminUserRole[1]) === String(auth.user._id) && role !== 'admin') return json({ success: false, message: 'You cannot remove your own admin role' }, 400);
    const user = await UserModel.findByIdAndUpdate(adminUserRole[1], { role }, { new: true }).select('username email DOB role isActive createdAt');
    if (!user) return json({ success: false, message: 'User not found' }, 404);
    return json({ success: true, user });
  }
  const adminUserStatus = path.match(/^admin\/users\/([^/]+)\/status$/);
  if (adminUserStatus && method === 'PATCH') {
    const auth = await requireAdmin(req); if (auth.error) return auth.error;
    if (String(adminUserStatus[1]) === String(auth.user._id)) return json({ success: false, message: 'You cannot disable your own account' }, 400);
    const user = await UserModel.findByIdAndUpdate(adminUserStatus[1], { isActive: !!body.isActive }, { new: true }).select('username email DOB role isActive createdAt');
    if (!user) return json({ success: false, message: 'User not found' }, 404);
    return json({ success: true, user });
  }
  const adminPostDelete = path.match(/^admin\/posts\/([^/]+)$/);
  if (adminPostDelete && method === 'DELETE') {
    const auth = await requireAdmin(req); if (auth.error) return auth.error;
    const post = await PostModel.findByIdAndDelete(adminPostDelete[1]);
    if (!post) return json({ success: false, message: 'Post not found' }, 404);
    return json({ success: true, message: 'Post deleted' });
  }
  if (path === 'admin/comments' && method === 'DELETE') {
    const auth = await requireAdmin(req); if (auth.error) return auth.error;
    const { postId, username, command, createdAt } = body;
    if (!postId || !username || !command) return json({ success: false, message: 'postId, username and command are required' }, 400);
    const post = await PostModel.findById(postId);
    if (!post) return json({ success: false, message: 'Post not found' }, 404);
    const before = post.commands.length;
    post.commands = post.commands.filter((c) => { const same = c.username === username && c.command === command; if (!same) return true; if (createdAt) return String(new Date(c.createdAt).getTime()) !== String(new Date(createdAt).getTime()); return false; });
    if (post.commands.length === before) { const idx = post.commands.findIndex((c) => c.username === username && c.command === command); if (idx >= 0) post.commands.splice(idx, 1); }
    post.markModified('commands'); await post.save();
    return json({ success: true, message: 'Comment deleted' });
  }

  // CHAT
  if (path === 'chat/users' && method === 'GET') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const q = String(qp.q || '').trim();
    const filter = { _id: { $ne: auth.user._id }, isActive: { $ne: false } };
    if (q) filter.username = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    const users = await UserModel.find(filter).select('username email role').limit(20).lean();
    return json({ success: true, users });
  }
  if (path === 'chat/requests' && method === 'POST') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const { toUsername } = body;
    if (!toUsername) return json({ success: false, message: 'Target username is required' }, 400);
    if (toUsername === auth.user.username) return json({ success: false, message: 'You cannot chat with yourself' }, 400);
    const target = await UserModel.findOne({ username: toUsername }).select('_id username email isActive');
    if (!target || target.isActive === false) return json({ success: false, message: 'User not found' }, 404);
    const existingConversation = await Conversation.findOne({ participants: { $all: [auth.user._id, target._id] } });
    if (existingConversation) return json({ success: true, message: 'Chat already available', conversationId: existingConversation._id });
    const existing = await ChatRequest.findOne({ $or: [{ fromUserId: auth.user._id, toUserId: target._id, status: 'pending' }, { fromUserId: target._id, toUserId: auth.user._id, status: 'pending' }] });
    if (existing) return json({ success: false, message: 'A chat request is already pending' }, 400);
    const request = await ChatRequest.create({ fromUserId: auth.user._id, fromUsername: auth.user.username, toUserId: target._id, toUsername: target.username, status: 'pending' });
    try { await notifyUser({ userId: target._id, email: target.email, type: 'chat_request', title: 'New chat request', message: `${auth.user.username} wants to start a personal chat with you.`, link: '/dashboard/chat', meta: { requestId: request._id, fromUsername: auth.user.username } }); } catch (e) { console.error(e.message); }
    return json({ success: true, request }, 201);
  }
  if (path === 'chat/requests' && method === 'GET') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const requests = await ChatRequest.find({ $or: [{ fromUserId: auth.user._id }, { toUserId: auth.user._id }] }).sort({ createdAt: -1 }).lean();
    return json({ success: true, requests });
  }
  const chatAccept = path.match(/^chat\/requests\/([^/]+)\/accept$/);
  if (chatAccept && method === 'PATCH') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const request = await ChatRequest.findById(chatAccept[1]);
    if (!request) return json({ success: false, message: 'Request not found' }, 404);
    if (String(request.toUserId) !== String(auth.user._id)) return json({ success: false, message: 'Not allowed' }, 403);
    if (request.status !== 'pending') return json({ success: false, message: 'Request already handled' }, 400);
    request.status = 'accepted'; await request.save();
    let conversation = await Conversation.findOne({ participants: { $all: [request.fromUserId, request.toUserId] } });
    if (!conversation) conversation = await Conversation.create({ participants: [request.fromUserId, request.toUserId], participantUsernames: [request.fromUsername, request.toUsername], lastMessage: 'Chat started', lastMessageAt: new Date() });
    try { await notifyUser({ userId: request.fromUserId, type: 'chat_request_accepted', title: 'Chat request accepted', message: `${auth.user.username} accepted your chat request.`, link: '/dashboard/chat', meta: { requestId: request._id, conversationId: conversation._id } }); } catch (e) { console.error(e.message); }
    return json({ success: true, request, conversationId: conversation._id });
  }
  const chatReject = path.match(/^chat\/requests\/([^/]+)\/reject$/);
  if (chatReject && method === 'PATCH') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const request = await ChatRequest.findById(chatReject[1]);
    if (!request) return json({ success: false, message: 'Request not found' }, 404);
    if (String(request.toUserId) !== String(auth.user._id)) return json({ success: false, message: 'Not allowed' }, 403);
    if (request.status !== 'pending') return json({ success: false, message: 'Request already handled' }, 400);
    request.status = 'rejected'; await request.save();
    try { await notifyUser({ userId: request.fromUserId, type: 'chat_request_rejected', title: 'Chat request declined', message: `${auth.user.username} declined your chat request.`, link: '/dashboard/chat', meta: { requestId: request._id } }); } catch (e) { console.error(e.message); }
    return json({ success: true, request });
  }
  if (path === 'chat/conversations' && method === 'GET') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const conversations = await Conversation.find({ participants: auth.user._id }).sort({ lastMessageAt: -1 }).lean();
    return json({ success: true, conversations });
  }
  const convoMsgs = path.match(/^chat\/conversations\/([^/]+)\/messages$/);
  if (convoMsgs && method === 'GET') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const convo = await Conversation.findById(convoMsgs[1]).lean();
    if (!convo) return json({ success: false, message: 'Conversation not found' }, 404);
    if (!convo.participants.some((p) => String(p) === String(auth.user._id))) return json({ success: false, message: 'Not allowed' }, 403);
    const messages = await Message.find({ conversationId: convo._id }).sort({ createdAt: 1 }).lean();
    await Message.updateMany({ conversationId: convo._id, readBy: { $ne: auth.user._id } }, { $addToSet: { readBy: auth.user._id } });
    return json({ success: true, messages });
  }
  if (convoMsgs && method === 'POST') {
    const auth = await requireAuth(req); if (auth.error) return auth.error;
    const { text } = body;
    if (!text || !String(text).trim()) return json({ success: false, message: 'Message is required' }, 400);
    const convo = await Conversation.findById(convoMsgs[1]);
    if (!convo) return json({ success: false, message: 'Conversation not found' }, 404);
    if (!convo.participants.some((p) => String(p) === String(auth.user._id))) return json({ success: false, message: 'Not allowed' }, 403);
    const msg = await Message.create({ conversationId: convo._id, senderId: auth.user._id, senderUsername: auth.user.username, text: String(text).trim(), readBy: [auth.user._id] });
    convo.lastMessage = String(text).trim().slice(0, 120); convo.lastMessageAt = new Date(); await convo.save();
    const recipientId = convo.participants.find((p) => String(p) !== String(auth.user._id));
    if (recipientId) { try { await notifyUser({ userId: recipientId, type: 'chat_message', title: 'New message', message: `${auth.user.username}: ${String(text).trim().slice(0, 100)}`, link: '/dashboard/chat', meta: { conversationId: convo._id } }); } catch (e) { console.error(e.message); } }
    return json({ success: true, message: msg }, 201);
  }

  return json({ success: false, message: `Route not found: ${method} /api/${path}` }, 404);
}

export async function GET(req) { try { return await handle(req, 'GET'); } catch (e) { console.error(e); return json({ success: false, message: e.message || 'Server error' }, 500); } }
export async function POST(req) { try { return await handle(req, 'POST'); } catch (e) { console.error(e); return json({ success: false, message: e.message || 'Server error' }, 500); } }
export async function PUT(req) { try { return await handle(req, 'PUT'); } catch (e) { console.error(e); return json({ success: false, message: e.message || 'Server error' }, 500); } }
export async function PATCH(req) { try { return await handle(req, 'PATCH'); } catch (e) { console.error(e); return json({ success: false, message: e.message || 'Server error' }, 500); } }
export async function DELETE(req) { try { return await handle(req, 'DELETE'); } catch (e) { console.error(e); return json({ success: false, message: e.message || 'Server error' }, 500); } }
