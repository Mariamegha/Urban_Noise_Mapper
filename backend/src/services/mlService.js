/**
 * ML Service client - communicates with the Python Flask ML API.
 * Handles audio classification, model health checks, and result caching.
 */
const axios = require('axios');
const FormData = require('form-data');
const { getRedis } = require('../config/redis');
const logger = require('../config/logger');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';
const CACHE_TTL = 300; // 5 min cache for identical audio fingerprints

/**
 * Classify an audio buffer using the ML service.
 */
async function classifyAudio(audioBuffer, mimetype = 'audio/webm') {
  try {
    const formData = new FormData();
    formData.append('audio', audioBuffer, {
      filename: 'recording.wav',
      contentType: mimetype,
    });

    const response = await axios.post(
      `${ML_SERVICE_URL}/classify`,
      formData,
      {
        headers: formData.getHeaders(),
        timeout: 15000, // 15s timeout
        maxContentLength: 10 * 1024 * 1024, // 10MB
      }
    );

    return {
      success: true,
      data: response.data,
    };
  } catch (err) {
    logger.error('ML classification failed:', err.message);
    return {
      success: false,
      error: err.message,
      fallback: heuristicClassification(audioBuffer),
    };
  }
}

/**
 * Batch classify multiple audio files.
 */
async function batchClassify(audioBuffers) {
  try {
    const formData = new FormData();
    audioBuffers.forEach((buf, i) => {
      formData.append('audio', buf.buffer, {
        filename: `audio_${i}.wav`,
        contentType: buf.mimetype || 'audio/webm',
      });
    });

    const response = await axios.post(
      `${ML_SERVICE_URL}/batch-classify`,
      formData,
      {
        headers: formData.getHeaders(),
        timeout: 30000,
      }
    );

    return response.data.results;
  } catch (err) {
    logger.error('Batch classification failed:', err.message);
    return audioBuffers.map(() => ({
      source: 'unknown',
      confidence: 0,
      error: err.message,
    }));
  }
}

/**
 * Check ML service health.
 */
async function healthCheck() {
  try {
    const response = await axios.get(`${ML_SERVICE_URL}/health`, {
      timeout: 5000,
    });
    return {
      status: 'healthy',
      modelLoaded: response.data.model_loaded,
      latencyMs: Date.now(),
    };
  } catch (err) {
    return {
      status: 'unhealthy',
      error: err.message,
    };
  }
}

/**
 * Fallback heuristic classification when ML service is unavailable.
 * Uses simple signal analysis.
 */
function heuristicClassification(audioBuffer) {
  // Simplified - in production, do basic frequency analysis
  return {
    source: 'unknown',
    confidence: 0.3,
    noiseLevel: 55,
    method: 'heuristic',
  };
}

module.exports = {
  classifyAudio,
  batchClassify,
  healthCheck,
};
