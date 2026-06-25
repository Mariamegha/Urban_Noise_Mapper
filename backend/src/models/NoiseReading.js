const mongoose = require('mongoose');

const noiseReadingSchema = new mongoose.Schema(
  {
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
    noiseLevel: {
      type: Number,
      required: true,
      min: 0,
      max: 200,
    },
    source: {
      type: String,
      enum: [
        'traffic',
        'construction',
        'honking',
        'industrial',
        'siren',
        'music',
        'speech',
        'animal',
        'unknown',
      ],
      default: 'unknown',
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    audioFileUrl: String,
    verified: {
      type: Boolean,
      default: false,
    },
    metadata: {
      device: String,
      appVersion: String,
    },
  },
  {
    timestamps: true,
  }
);

// Geospatial index for location queries
noiseReadingSchema.index({ location: '2dsphere' });
// Time-based index for recent queries
noiseReadingSchema.index({ createdAt: -1 });
// Compound index for area + time queries
noiseReadingSchema.index({ location: '2dsphere', createdAt: -1 });

module.exports = mongoose.model('NoiseReading', noiseReadingSchema);
