import jwt from 'jsonwebtoken';

export const signToken = (user) => {
  const secret = process.env.JWT_SECRET || 'dev-secret-change-me';
  return jwt.sign(
    { id: user._id.toString(), username: user.username, email: user.email, role: user.role || 'user' },
    secret,
    { expiresIn: '7d' }
  );
};

export const safeUser = (user) => ({
  id: user._id?.toString?.() || user.id,
  username: user.username,
  email: user.email,
  DOB: user.DOB || user.dob || '',
  role: user.role || 'user',
  isActive: user.isActive !== false,
  avatar: user.avatar || '',
});
