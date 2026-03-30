import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
      default: 'Untitled Note',
    },
    content: {
      type: String,
      default: '',
    },
    tags: {
      type: [String],
      default: [],
    },
    color: {
      type: String,
      enum: ['default', 'amber', 'rose', 'emerald', 'sky', 'violet'],
      default: 'default',
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    aiSummary: {
      type: String,
      default: null,
    },
    wordCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Auto-compute word count before save
noteSchema.pre('save', function (next) {
  if (this.content) {
    this.wordCount = this.content
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 0).length;
  } else {
    this.wordCount = 0;
  }
  next();
});

// Text index for search
noteSchema.index({ title: 'text', content: 'text', tags: 'text' });

export default mongoose.model('Note', noteSchema);
