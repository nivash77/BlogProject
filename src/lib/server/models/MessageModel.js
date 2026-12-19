import mongoose from 'mongoose';
const { Schema, model, models } = mongoose;

const messageSchema = new Schema({
  conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
  senderId: { type: Schema.Types.ObjectId, ref: 'Users', required: true },
  senderUsername: { type: String, required: true },
  text: { type: String, required: true, trim: true },
  readBy: [{ type: Schema.Types.ObjectId, ref: 'Users' }],
}, { timestamps: true });

const Message = models.Message || model('Message', messageSchema);
export default Message;
