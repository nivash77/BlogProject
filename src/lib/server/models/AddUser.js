import bcrypt from 'bcrypt';
import mongoose from 'mongoose';

const { model, models, Schema } = mongoose;

const addUserSchema = new Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true, select: false },
  DOB: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  isActive: { type: Boolean, default: true },
  avatar: { type: String, default: '' },
  emailVerified: { type: Boolean, default: false },
  emailOtp: { type: String, select: false },
  emailOtpExpires: { type: Date },
  resetOtp: { type: String, select: false },
  resetOtpExpires: { type: Date },
}, { timestamps: true });

addUserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    this.password = await bcrypt.hash(this.password, 10);
    next();
  } catch (error) {
    next(error);
  }
});

addUserSchema.methods.comparePassword = async function (plainTextPassword) {
  return bcrypt.compare(plainTextPassword, this.password);
};

const addUserModel = models.Users || model('Users', addUserSchema);
export default addUserModel;
