const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    locationName: {
      type: String,
      maxlength: 200,
    },
    source: {
      type: String,
      enum: [
        'traffic', 'construction', 'honking', 'industrial',
        'siren', 'music', 'speech', 'animal', 'unknown',
      ],
      required: true,
    },
    severity: {
      type: Number,
      min: 1,
      max: 5,
      required: true,
    },
    noiseLevel: {
      type: Number,
      min: 0,
      max: 200,
    },
    note: {
      type: String,
      maxlength: 500,
    },
    audioUrl: String,
    photoUrl: String,
    upvotes: {
      type: Number,
      default: 0,
    },
    downvotes: {
      type: Number,
      default: 0,
    },
    votedBy: [{
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      vote: { type: String, enum: ['up', 'down'] },
    }],
    flagged: {
      type: Boolean,
      default: false,
    },
    flagCount: {
      type: Number,
      default: 0,
    },
    verified: {
      type: Boolean,
      default: false,
    },
    // Spam detection score from ML model (0 = legit, 1 = spam)
    spamScore: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Geospatial index for nearby queries
reportSchema.index({ location: '2dsphere' });
// Time-based index
reportSchema.index({ createdAt: -1 });
// User reports count
reportSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Report', reportSchema);
