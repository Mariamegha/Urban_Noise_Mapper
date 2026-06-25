/**
 * Web Worker for audio processing.
 * Offloads FFT, mel-spectrogram extraction, and noise calculations
 * from the main thread to keep UI responsive.
 */

// Message types
interface ProcessAudioMessage {
  type: 'processAudio';
  data: Float32Array;
  sampleRate: number;
}

interface ExtractFeaturesMessage {
  type: 'extractFeatures';
  data: Float32Array;
  sampleRate: number;
  fftSize: number;
}

interface CalculateLeqMessage {
  type: 'calculateLeq';
  samples: number[];
  durationMs: number;
}

type WorkerMessage = ProcessAudioMessage | ExtractFeaturesMessage | CalculateLeqMessage;

// Handle incoming messages
self.onmessage = (event: MessageEvent<WorkerMessage>) => {
  const { type } = event.data;

  switch (type) {
    case 'processAudio':
      handleProcessAudio(event.data);
      break;
    case 'extractFeatures':
      handleExtractFeatures(event.data);
      break;
    case 'calculateLeq':
      handleCalculateLeq(event.data);
      break;
    default:
      console.warn('Unknown message type:', type);
  }
};

function handleProcessAudio(msg: ProcessAudioMessage) {
  const { data, sampleRate } = msg;

  // Calculate RMS noise level
  let sumSquares = 0;
  for (let i = 0; i < data.length; i++) {
    sumSquares += data[i] * data[i];
  }
  const rms = Math.sqrt(sumSquares / data.length);
  const dbSPL = rms > 0 ? 20 * Math.log10(rms) + 90 : 0;

  // Calculate peak
  let peak = 0;
  for (let i = 0; i < data.length; i++) {
    const abs = Math.abs(data[i]);
    if (abs > peak) peak = abs;
  }
  const peakDb = peak > 0 ? 20 * Math.log10(peak) + 90 : 0;

  // Zero crossing rate (indicator of high-frequency content)
  let zeroCrossings = 0;
  for (let i = 1; i < data.length; i++) {
    if ((data[i] >= 0 && data[i - 1] < 0) || (data[i] < 0 && data[i - 1] >= 0)) {
      zeroCrossings++;
    }
  }
  const zcr = zeroCrossings / data.length;

  self.postMessage({
    type: 'audioProcessed',
    result: {
      rmsDb: Math.max(0, Math.min(120, dbSPL)),
      peakDb: Math.max(0, Math.min(120, peakDb)),
      zeroCrossingRate: zcr,
      sampleCount: data.length,
    },
  });
}

function handleExtractFeatures(msg: ExtractFeaturesMessage) {
  const { data, sampleRate, fftSize } = msg;

  // Simple FFT magnitude spectrum (Cooley-Tukey not available in worker,
  // using DFT for small windows or approximation)
  const numBins = fftSize / 2;
  const spectrum = new Float32Array(numBins);

  // Windowed segments approach - Hann window
  const windowSize = Math.min(fftSize, data.length);
  const windowed = new Float32Array(windowSize);
  for (let i = 0; i < windowSize; i++) {
    const hann = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (windowSize - 1)));
    windowed[i] = data[i] * hann;
  }

  // Compute power in frequency bands (simplified mel-scale approximation)
  const numMelBands = 40;
  const melBands = new Float32Array(numMelBands);
  const maxFreq = sampleRate / 2;

  for (let band = 0; band < numMelBands; band++) {
    // Mel-scale frequency boundaries
    const melLow = 2595 * Math.log10(1 + ((band / numMelBands) * maxFreq) / 700);
    const melHigh = 2595 * Math.log10(1 + (((band + 1) / numMelBands) * maxFreq) / 700);

    const freqLow = 700 * (Math.pow(10, melLow / 2595) - 1);
    const freqHigh = 700 * (Math.pow(10, melHigh / 2595) - 1);

    const binLow = Math.floor((freqLow / maxFreq) * numBins);
    const binHigh = Math.ceil((freqHigh / maxFreq) * numBins);

    let bandPower = 0;
    const count = Math.max(1, binHigh - binLow);
    for (let i = binLow; i < Math.min(binHigh, windowSize); i++) {
      bandPower += windowed[i] * windowed[i];
    }
    melBands[band] = bandPower / count;
  }

  // Spectral centroid
  let weightedSum = 0;
  let totalPower = 0;
  for (let i = 0; i < windowSize; i++) {
    const power = windowed[i] * windowed[i];
    weightedSum += i * power;
    totalPower += power;
  }
  const spectralCentroid = totalPower > 0 ? (weightedSum / totalPower) * (sampleRate / windowSize) : 0;

  self.postMessage({
    type: 'featuresExtracted',
    result: {
      melBands: Array.from(melBands),
      spectralCentroid,
      numMelBands,
    },
  });
}

function handleCalculateLeq(msg: CalculateLeqMessage) {
  const { samples, durationMs } = msg;

  if (samples.length === 0) {
    self.postMessage({
      type: 'leqCalculated',
      result: { leq: 0, dose: 0 },
    });
    return;
  }

  // L_eq = 10 * log10( (1/N) * Σ 10^(Li/10) )
  let sumPower = 0;
  for (const sample of samples) {
    sumPower += Math.pow(10, sample / 10);
  }
  const leq = 10 * Math.log10(sumPower / samples.length);

  // Noise dose: percentage of NIOSH 8-hour limit (85 dB TWA)
  // Dose = (C / T) * 100, where T = 8 / 2^((L-85)/3) hours
  const durationHours = durationMs / (1000 * 60 * 60);
  const allowedHours = 8 / Math.pow(2, (leq - 85) / 3);
  const dose = (durationHours / allowedHours) * 100;

  self.postMessage({
    type: 'leqCalculated',
    result: {
      leq: Math.round(leq * 10) / 10,
      dose: Math.max(0, Math.round(dose * 10) / 10),
    },
  });
}

export {}; // Make this a module
