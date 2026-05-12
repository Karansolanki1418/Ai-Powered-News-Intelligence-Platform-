const mongoose = require('mongoose');

const savedArticleSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    article: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Article',
      required: true,
    },
    collection: {
      type: String,
      default: 'General',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      maxlength: 500,
    },
  },
  { timestamps: true }
);

// Ensure a user can only save an article once
savedArticleSchema.index({ user: 1, article: 1 }, { unique: true });

module.exports = mongoose.model('SavedArticle', savedArticleSchema);
