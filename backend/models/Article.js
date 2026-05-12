const mongoose = require('mongoose');

const articleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      default: '',
    },
    content: {
      type: String,
      default: '',
    },
    source: {
      type: String,
      default: 'Unknown',
      index: true,
    },
    author: {
      type: String,
      default: 'Unknown',
    },
    url: {
      type: String,
      required: true,
      unique: true,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      default: 'General',
      index: true,
    },
    language: {
      type: String,
      default: 'en',
    },
    country: {
      type: String,
      default: '',
    },
    publishedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    // AI-processed fields
    sentiment: {
      type: String,
      enum: ['Positive', 'Negative', 'Neutral', ''],
      default: '',
      index: true,
    },
    sentimentScore: {
      type: Number,
      default: 0,
      min: -1,
      max: 1,
    },
    summary: {
      type: String,
      default: '',
    },
    insights: {
      type: [String],
      default: [],
    },
    aiProcessed: {
      type: Boolean,
      default: false,
      index: true,
    },
    aiConfidence: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
  },
  { timestamps: true }
);

// Text index for full-text search
articleSchema.index({ title: 'text', description: 'text', content: 'text' });

// Compound index for common queries
articleSchema.index({ category: 1, sentiment: 1, publishedAt: -1 });

// Index for analytics keyword/anomaly pipelines
articleSchema.index({ publishedAt: -1, aiProcessed: 1 });

module.exports = mongoose.model('Article', articleSchema);
