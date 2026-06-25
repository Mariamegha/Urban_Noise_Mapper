/**
 * TensorFlow.js / TFLite model loader and inference service.
 * Loads a quantized audio classifier model for on-device classification.
 */

import { NoiseSource } from '../types';

const CATEGORIES: NoiseSource[] = [
  'traffic', 'construction', 'honking', 'industrial',
  'siren', 'music', 'speech', 'animal', 'unknown',
];

// Model state
let model: any = null;
let isLoading = false;

/**
 * Load the TFLite model for audio classification.
 * Falls back to server-side inference if loading fails.
 */
export async function loadModel(): Promise<boolean> {
  if (model) return true;
  if (isLoading) return false;

  isLoading = true;
  try {
    // Try loading TF.js model (would be bundled with the app)
    const tf = await import('@tensorflow/tfjs');
    await tf.ready();

    // Attempt to load from model path
    model = await tf.loadLayersModel('/models/audio_classifier/model.json');
    console.log('ML model loaded successfully (client-side)');
    return true;
  } catch (err) {
    console.warn('Client-side model loading failed, will use server inference:', err);
    return false;
  } finally {
    isLoading = false;
  }
}

/**
 * Classify audio features using the loaded model.
 * Features should be a 1D array (e.g., mel-spectrogram summary).
 */
export async function classifyFeatures(
  features: number[]
): Promise<{ source: NoiseSource; confidence: number; allScores: Record<string, number> } | null> {
  if (!model) return null;

  try {
    const tf = await import('@tensorflow/tfjs');
    const inputTensor = tf.tensor2d([features]);
    const prediction = model.predict(inputTensor) as any;
    const scores = await prediction.data();

    inputTensor.dispose();
    prediction.dispose();

    // Find top prediction
    let maxIdx = 0;
    let maxScore = 0;
    const allScores: Record<string, number> = {};

    for (let i = 0; i < scores.length && i < CATEGORIES.length; i++) {
      allScores[CATEGORIES[i]] = scores[i];
      if (scores[i] > maxScore) {
        maxScore = scores[i];
        maxIdx = i;
      }
    }

    return {
      source: CATEGORIES[maxIdx],
      confidence: maxScore,
      allScores,
    };
  } catch (err) {
    console.error('Client-side inference failed:', err);
    return null;
  }
}

/**
 * Extract features from raw audio data suitable for model input.
 * Returns a fixed-size feature vector.
 */
export function extractModelFeatures(
  audioData: Float32Array,
  sampleRate: number = 22050
): number[] {
  const features: number[] = [];

  // Compute simple spectral features
  const frameSize = 2048;
  const hopSize = 512;
  const numFrames = Math.floor((audioData.length - frameSize) / hopSize);

  // Mean and std of signal
  let sum = 0;
  let sumSq = 0;
  for (let i = 0; i < audioData.length; i++) {
    sum += audioData[i];
    sumSq += audioData[i] * audioData[i];
  }
  const mean = sum / audioData.length;
  const std = Math.sqrt(sumSq / audioData.length - mean * mean);
  features.push(mean, std);

  // RMS energy
  const rms = Math.sqrt(sumSq / audioData.length);
  features.push(rms);

  // Zero crossing rate
  let zcr = 0;
  for (let i = 1; i < audioData.length; i++) {
    if ((audioData[i] >= 0) !== (audioData[i - 1] >= 0)) zcr++;
  }
  features.push(zcr / audioData.length);

  // Simplified spectral features per frame
  const frameMeans: number[] = [];
  for (let frame = 0; frame < Math.min(numFrames, 20); frame++) {
    const start = frame * hopSize;
    let frameSum = 0;
    for (let i = start; i < start + frameSize && i < audioData.length; i++) {
      frameSum += audioData[i] * audioData[i];
    }
    frameMeans.push(Math.sqrt(frameSum / frameSize));
  }

  // Pad to fixed length
  while (frameMeans.length < 20) frameMeans.push(0);
  features.push(...frameMeans);

  // Pad total features to model input size (1024)
  while (features.length < 1024) features.push(0);

  return features.slice(0, 1024);
}

/**
 * Check if model is loaded and ready for inference.
 */
export function isModelReady(): boolean {
  return model !== null;
}
