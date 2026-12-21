import mongoose from 'mongoose';

const chunkSchema = new mongoose.Schema(
  {
    index: { type: Number, required: true },
    text: { type: String, required: true },
    keywords: [{ type: String }],
  },
  { _id: false }
);

const slideSchema = new mongoose.Schema(
  {
    slideNumber: { type: Number, required: true },
    title: { type: String, default: '' },
    content: { type: String, required: true },
  },
  { _id: false }
);

const resourceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    type: {
      type: String,
      enum: ['resume', 'job_description', 'presentation', 'syllabus', 'study_material', 'other'],
      default: 'study_material',
      index: true,
    },
    originalFileName: { type: String, default: 'pasted-text.txt' },
    mimeType: { type: String, default: 'text/plain' },
    fileSize: { type: Number, default: 0 },
    extractedText: { type: String, required: true },
    chunks: [chunkSchema],
    slides: [slideSchema],
  },
  { timestamps: true }
);

resourceSchema.index({ userId: 1, createdAt: -1 });

export const Resource = mongoose.model('Resource', resourceSchema);
