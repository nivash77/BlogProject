import mongoose from 'mongoose';
const { Schema, model, models } = mongoose;

const conversationSchema = new Schema({
  participants: [{ type: Schema.Types.ObjectId, ref: 'Users', required: true }],
  participantUsernames: [{ type: String }],
  lastMessage: { type: String, default: '' },
  lastMessageAt: { type: Date, default: Date.now },
}, { timestamps: true });

conversationSchema.index({ participants: 1 });

const Conversation = models.Conversation || model('Conversation', conversationSchema);
export default Conversation;
