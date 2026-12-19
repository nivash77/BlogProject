import mongoose from 'mongoose';

const { Schema, model, models } = mongoose;

const notificationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'Users', required: true, index: true },
  type: { type: String, required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  link: { type: String, default: '' },
  isRead: { type: Boolean, default: false },
  meta: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true });

const NotificationModel = models.Notification || model('Notification', notificationSchema);
export default NotificationModel;
