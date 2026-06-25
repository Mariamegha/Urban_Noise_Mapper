import { useState, useEffect, useRef, useCallback } from 'react';

interface NoiseLevelState {
  currentDb: number;
  peakDb: number;
  averageDb: number;
  isMonitoring: boolean;
  duration: number; // seconds
  leq: number; // equivalent continuous noise level
  dose: number; // NIOSH dose percentage
}

/**
 * Hook for continuous noise level monitoring via microphone.
 * Uses WebAudio API analyser for real-time dB measurements.
 * Offloads Leq calculation to a Web Worker.
 */
export function useNoiseLevel() {
  const [state, setState] = useState<NoiseLevelState>({
    currentDb: 0,
    peakDb: 0,
    averageDb: 0,
    isMonitoring: false,
    duration: 0,
    leq: 0,
    dose: 0,
  });

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const samplesRef = useRef<number[]>([]);
  const workerRef = useRef<Worker | null>(null);

  const startMonitoring = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      streamRef.current = stream;

      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.8;
      source.connect(analyser);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      samplesRef.current = [];

      setState((prev) => ({ ...prev, isMonitoring: true, duration: 0, peakDb: 0 }));

      // Duration timer
      timerRef.current = setInterval(() => {
        setState((prev) => ({ ...prev, duration: prev.duration + 1 }));
      }, 1000);

      // Start monitoring loop
      monitor();

      // Initialize worker for Leq calculations
      try {
        workerRef.current = new Worker(
          new URL('../components/Audio/AudioProcessor.worker.ts', import.meta.url)
        );
        workerRef.current.onmessage = (e) => {
          if (e.data.type === 'leqCalculated') {
            setState((prev) => ({
              ...prev,
              leq: e.data.result.leq,
              dose: e.data.result.dose,
            }));
          }
        };
      } catch (err) {
        // Worker may not be available in all environments
      }
    } catch (err) {
      console.error('Failed to start noise monitoring:', err);
    }
  }, []);

  const stopMonitoring = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (timerRef.current) clearInterval(timerRef.current);

    streamRef.current?.getTracks().forEach((t) => t.stop());
    audioContextRef.current?.close();
    workerRef.current?.terminate();

    setState((prev) => ({ ...prev, isMonitoring: false }));
  }, []);

  const monitor = () => {
    if (!analyserRef.current) return;

    const bufferLength = analyserRef.current.fftSize;
    const timeData = new Uint8Array(bufferLength);

    const frame = () => {
      analyserRef.current!.getByteTimeDomainData(timeData);

      // RMS calculation
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        const normalized = (timeData[i] - 128) / 128;
        sum += normalized * normalized;
      }
      const rms = Math.sqrt(sum / bufferLength);
      const db = Math.max(0, Math.min(120, 20 * Math.log10(rms) + 90));

      samplesRef.current.push(db);

      // Keep last 5 minutes of samples (~300 at 1/frame-batch)
      if (samplesRef.current.length > 18000) {
        samplesRef.current = samplesRef.current.slice(-18000);
      }

      // Calculate running average
      const recentSamples = samplesRef.current.slice(-300);
      const avg = recentSamples.reduce((a, b) => a + b, 0) / recentSamples.length;

      setState((prev) => ({
        ...prev,
        currentDb: Math.round(db),
        peakDb: Math.max(prev.peakDb, Math.round(db)),
        averageDb: Math.round(avg),
      }));

      // Periodically calculate Leq in worker (every 5 seconds)
      if (samplesRef.current.length % 300 === 0 && workerRef.current) {
        workerRef.current.postMessage({
          type: 'calculateLeq',
          samples: samplesRef.current,
          durationMs: samplesRef.current.length * 16, // ~16ms per frame
        });
      }

      animFrameRef.current = requestAnimationFrame(frame);
    };

    frame();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopMonitoring();
    };
  }, [stopMonitoring]);

  return {
    ...state,
    startMonitoring,
    stopMonitoring,
  };
}
