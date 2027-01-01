import nodemailer from 'nodemailer';
import NotificationModel from './models/NotificationModel.js';
import UserModel from './models/AddUser.js';

export async function sendNotificationEmail({ to, subject, text }) {
  if (!to) return { skipped: true, reason: 'no-recipient' };

  const host = process.env.SMTP_HOST || process.env.NEXT_PUBLIC_SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || process.env.NEXT_PUBLIC_SMTP_PORT) || 587;
  const user = process.env.SMTP_USER || process.env.NEXT_PUBLIC_SMTP_USER;
  const pass = process.env.SMTP_PASSWORD || process.env.NEXT_PUBLIC_SMTP_PASSWORD;

  if (!host || !user || !pass) {
    return { skipped: true, reason: 'smtp-not-configured' };
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || user,
    to,
    subject,
    text,
  });

  return { sent: true };
}

export async function notifyUser({ userId, email, type, title, message, link = '', meta = {} }) {
  if (!userId) return null;

  const notification = await NotificationModel.create({
    userId,
    type,
    title,
    message,
    link,
    meta,
  });

  let to = email;
  if (!to) {
    const u = await UserModel.findById(userId).select('email').lean();
    to = u?.email;
  }

  try {
    await sendNotificationEmail({ to, subject: title, text: message });
  } catch (err) {
    // Do not fail the main action if email sending fails.
    console.error('Notification email failed:', err.message);
  }

  return notification;
}
