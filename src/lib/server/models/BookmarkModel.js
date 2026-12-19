import mongoose from 'mongoose';

const { model, models, Schema } = mongoose;

const BookmarkSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'Users', required: true, index: true },
    postId: { type: Schema.Types.ObjectId, ref: 'Post', required: true, index: true },
  },
  { timestamps: true }
);

BookmarkSchema.index({ userId: 1, postId: 1 }, { unique: true });

const BookmarkModel = models.Bookmark || model('Bookmark', BookmarkSchema);
export default BookmarkModel;
