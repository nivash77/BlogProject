import mongoose from 'mongoose';

const { model, models, Schema } = mongoose;

const PostSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, default: '', index: true },
    excerpt: { type: String, default: '' },
    desc: { type: String, required: true },
    img: { type: String, default: '' },
    author: { type: String, required: true, index: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'Users', index: true },
    date: { type: String, required: true },
    category: { type: String, required: true, index: true },
    tags: { type: [String], default: [] },
    status: { type: String, enum: ['draft', 'published', 'scheduled'], default: 'published', index: true },
    scheduledAt: { type: Date, default: null },
    commands: {
      type: [
        {
          username: { type: String, required: true },
          command: { type: String, required: true },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      required: false,
      default: [],
    },
    views: { type: Number, default: 0 },
    viewedBy: { type: [String], default: [] },
    likedBy: { type: [String], default: [] },
    likes: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

PostSchema.virtual('short_description').get(function () {
  const source = this.excerpt || this.desc || '';
  const plain = source.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return plain.substring(0, 120) + (plain.length > 120 ? '...' : '');
});

PostSchema.pre('save', function (next) {
  if (!this.slug && this.title) {
    this.slug = this.title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  }
  if (!this.excerpt && this.desc) {
    const plain = this.desc.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    this.excerpt = plain.substring(0, 160);
  }
  next();
});

const PostModel = models.Post || model('Post', PostSchema);
export default PostModel;
