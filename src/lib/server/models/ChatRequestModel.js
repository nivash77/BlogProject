import mongoose from 'mongoose';
const { Schema, model, models } = mongoose;

const chatRequestSchema = new Schema({
  fromUserId: { type: Schema.Types.ObjectId, ref: 'Users', required: true, index: true },
  fromUsername: { type: String, required: true },
  toUserId: { type: Schema.Types.ObjectId, ref: 'Users', required: true, index: true },
  toUsername: { type: String, required: true },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending', index: true },
}, { timestamps: true });

chatRequestSchema.index({ fromUserId: 1, toUserId: 1, status: 1 });

const ChatRequest = models.ChatRequest || model('ChatRequest', chatRequestSchema);
export default ChatRequest;
