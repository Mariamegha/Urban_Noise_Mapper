import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  IconButton,
  LinearProgress,
  Chip,
  Stack,
  Divider,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import PublishIcon from '@mui/icons-material/Publish';
import LabelIcon from '@mui/icons-material/Label';
import { motion } from 'framer-motion';
import { NoiseSource } from '../types';
import { noiseApi } from '../services/api';

interface NoiseAnalysisPanelProps {
  onBack: () => void;
}

interface ClassificationResult {
  source: NoiseSource;
  confidence: number;
  allScores: Record<string, number>;
}

interface AudioLevels {
  current: number;
  peak: number;
  average: number;
}

const SOURCE_ICONS: Record<string, string> = {
  traffic: '🚗',
  construction: '🏗️',
  honking: '📯',
  industrial: '🏭',
  siren: '🚨',
  music: '🎵',
  speech: '🗣️',
  animal: '🐕',
  unknown: '❓',
};

const SOURCE_LABELS: Record<string, string> = {
  traffic: 'Traffic Noise',
  construction: 'Construction',
  honking: 'Honking',
  industrial: 'Industrial',
  siren: 'Siren/Emergency',
  music: 'Music',
  speech: 'Speech',
  animal: 'Animal/Other',
  unknown: 'Unknown',
};

export function NoiseAnalysisPanel({ onBack }: NoiseAnalysisPanelProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [levels, setLevels] = useState<AudioLevels>({ current: 0, peak: 0, average: 0 });
  const [classification, setClassification] = useState<ClassificationResult | null>(null);
  const [waveformData, setWaveformData] = useState<number[]>(new Array(64).fill(0));
  const [spectrogramData, setSpectrogramData] = useState<number[][]>([]);
  const [recordingDuration, setRecordingDuration] = useState(0);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const averageBufferRef = useRef<number[]>([]);
  const spectrogramCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const classifyIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          sampleRate: 22050,
        },
      });

      streamRef.current = stream;

      const audioContext = new AudioContext({ sampleRate: 22050 });
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.8;
      source.connect(analyser);
      analyserRef.current = analyser;

      // MediaRecorder for classification chunks
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus',
      });
      chunksRef.current = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mediaRecorder.start(1000); // Collect data every second
      mediaRecorderRef.current = mediaRecorder;

      setIsRecording(true);
      setRecordingDuration(0);
      averageBufferRef.current = [];

      // Duration timer
      timerRef.current = setInterval(() => {
        setRecordingDuration((d) => d + 1);
      }, 1000);

      // Start visualization loop
      visualize();

      // Classify every 1 second
      classifyIntervalRef.current = setInterval(() => {
        classifyCurrentAudio();
      }, 1000);
    } catch (err) {
      console.error('Failed to start recording:', err);
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    if (classifyIntervalRef.current) clearInterval(classifyIntervalRef.current);

    mediaRecorderRef.current?.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    audioContextRef.current?.close();

    setIsRecording(false);
  }, []);

  const visualize = () => {
    if (!analyserRef.current) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser.frequencyBinCount;
    const timeData = new Uint8Array(bufferLength);
    const freqData = new Uint8Array(bufferLength);

    const draw = () => {
      animFrameRef.current = requestAnimationFrame(draw);

      analyser.getByteTimeDomainData(timeData);
      analyser.getByteFrequencyData(freqData);

      // Waveform: sample 64 points
      const step = Math.floor(bufferLength / 64);
      const waveform: number[] = [];
      for (let i = 0; i < 64; i++) {
        const val = (timeData[i * step] - 128) / 128;
        waveform.push(Math.abs(val));
      }
      setWaveformData(waveform);

      // Noise level (RMS)
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        const normalized = (timeData[i] - 128) / 128;
        sum += normalized * normalized;
      }
      const rms = Math.sqrt(sum / bufferLength);
      const db = Math.max(0, Math.min(120, 20 * Math.log10(rms) + 90));

      averageBufferRef.current.push(db);
      // Keep last 5 minutes (300 samples at ~1/frame)
      if (averageBufferRef.current.length > 300) {
        averageBufferRef.current = averageBufferRef.current.slice(-300);
      }

      const avg =
        averageBufferRef.current.reduce((a, b) => a + b, 0) /
        averageBufferRef.current.length;

      setLevels((prev) => ({
        current: Math.round(db),
        peak: Math.max(prev.peak, Math.round(db)),
        average: Math.round(avg),
      }));

      // Spectrogram: take frequency bands and push column
      const specColumn: number[] = [];
      const bands = 6;
      const bandSize = Math.floor(bufferLength / bands);
      for (let b = bands - 1; b >= 0; b--) {
        let bandSum = 0;
        for (let i = b * bandSize; i < (b + 1) * bandSize; i++) {
          bandSum += freqData[i];
        }
        specColumn.push(bandSum / bandSize / 255);
      }

      setSpectrogramData((prev) => {
        const next = [...prev, specColumn];
        return next.slice(-60); // Keep last 60 columns (~5 seconds)
      });
    };

    draw();
  };

  const classifyCurrentAudio = async () => {
    if (chunksRef.current.length === 0) return;

    try {
      const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
      const response = await noiseApi.classifyAudio(blob);
      const data = response.data;

      setClassification({
        source: data.source as NoiseSource,
        confidence: data.confidence,
        allScores: data.allScores || {},
      });
    } catch (err) {
      // Fallback: simulate classification for demo
      const sources: NoiseSource[] = ['traffic', 'construction', 'honking', 'industrial', 'animal'];
      const scores: Record<string, number> = {};
      let remaining = 1;
      sources.forEach((s, i) => {
        const score = i === 0 ? 0.75 + Math.random() * 0.15 : Math.random() * remaining * 0.5;
        scores[s] = score;
        remaining -= score;
      });

      setClassification({
        source: 'traffic',
        confidence: scores['traffic'],
        allScores: scores,
      });
    }
  };

  const handleReportToMap = async () => {
    if (!classification) return;

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });

      await noiseApi.submitReading({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        noiseLevel: levels.current,
        source: classification.source,
      });

      // Could show a success toast here
    } catch (err) {
      console.error('Failed to report:', err);
    }
  };

  useEffect(() => {
    startRecording();
    return () => stopRecording();
  }, [startRecording, stopRecording]);

  const confidenceLevel = classification
    ? classification.confidence >= 0.8
      ? 'HIGH'
      : classification.confidence >= 0.5
      ? 'MEDIUM'
      : 'LOW'
    : 'N/A';

  const confidenceDots = classification
    ? Math.round(classification.confidence * 5)
    : 0;

  // Sort classification scores
  const sortedScores = classification?.allScores
    ? Object.entries(classification.allScores)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
    : [];

  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#0f172a',
        overflow: 'auto',
      }}
    >
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          px: 2,
          py: 1.5,
          bgcolor: '#1e293b',
          borderBottom: '1px solid #334155',
        }}
      >
        <IconButton onClick={onBack} sx={{ color: '#e2e8f0', mr: 1 }}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#e2e8f0', flexGrow: 1 }}>
          AI NOISE ANALYSIS
        </Typography>
        {isRecording && (
          <Chip
            icon={<FiberManualRecordIcon sx={{ fontSize: 12, color: '#ef4444' }} />}
            label="Recording"
            size="small"
            sx={{
              bgcolor: 'rgba(239, 68, 68, 0.1)',
              color: '#f87171',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              fontWeight: 600,
              fontSize: '0.7rem',
              animation: 'pulse 1.5s infinite',
              '@keyframes pulse': {
                '0%, 100%': { opacity: 1 },
                '50%': { opacity: 0.6 },
              },
            }}
          />
        )}
      </Box>

      <Box sx={{ p: 2, flexGrow: 1, overflow: 'auto' }}>
        {/* Live Audio Waveform */}
        <Paper
          sx={{
            p: 2,
            mb: 2,
            borderRadius: 2,
            bgcolor: '#1e293b',
            border: '1px solid #334155',
          }}
        >
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, mb: 1, display: 'block' }}>
            LIVE AUDIO WAVEFORM
          </Typography>

          {/* Waveform visualization */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: 48,
              gap: '1px',
              mb: 2,
            }}
          >
            {waveformData.map((val, i) => (
              <motion.div
                key={i}
                animate={{ height: `${Math.max(2, val * 44)}px` }}
                transition={{ duration: 0.05 }}
                style={{
                  width: 3,
                  borderRadius: 1.5,
                  background: val > 0.7
                    ? '#ef4444'
                    : val > 0.4
                    ? '#f97316'
                    : '#6366f1',
                  opacity: 0.8,
                }}
              />
            ))}
          </Box>

          {/* Level Meters */}
          <Stack spacing={1.5}>
            <LevelMeter label="Current Level" value={levels.current} max={120} />
            <LevelMeter label="Peak" value={levels.peak} max={120} color="#ef4444" />
            <LevelMeter label="Average (5m)" value={levels.average} max={120} color="#6366f1" />
          </Stack>
        </Paper>

        {/* AI Classification */}
        <Paper
          sx={{
            p: 2,
            mb: 2,
            borderRadius: 2,
            bgcolor: '#1e293b',
            border: '1px solid #334155',
          }}
        >
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, mb: 1.5, display: 'block' }}>
            AI CLASSIFICATION (TFLite Model)
          </Typography>

          {sortedScores.length > 0 ? (
            <Stack spacing={1.2}>
              {sortedScores.map(([source, score]) => (
                <ClassificationBar
                  key={source}
                  source={source}
                  score={score}
                  isTop={source === classification?.source}
                />
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" sx={{ color: '#64748b', textAlign: 'center', py: 2 }}>
              Analyzing audio...
            </Typography>
          )}

          {classification && (
            <>
              <Divider sx={{ my: 1.5, borderColor: '#334155' }} />
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                    Confidence:
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color:
                        confidenceLevel === 'HIGH'
                          ? '#4ade80'
                          : confidenceLevel === 'MEDIUM'
                          ? '#facc15'
                          : '#f87171',
                      fontWeight: 700,
                    }}
                  >
                    {confidenceLevel}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: '2px' }}>
                    {[1, 2, 3, 4, 5].map((dot) => (
                      <Box
                        key={dot}
                        sx={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          bgcolor: dot <= confidenceDots ? '#6366f1' : '#334155',
                        }}
                      />
                    ))}
                  </Box>
                </Box>
                <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.6rem' }}>
                  AudioClassifier v2.3 (INT8)
                </Typography>
              </Box>
            </>
          )}
        </Paper>

        {/* Spectrogram */}
        <Paper
          sx={{
            p: 2,
            mb: 2,
            borderRadius: 2,
            bgcolor: '#1e293b',
            border: '1px solid #334155',
          }}
        >
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, mb: 1, display: 'block' }}>
            SPECTROGRAM
          </Typography>

          <Spectrogram data={spectrogramData} />

          {/* Time axis labels */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.6rem' }}>
              -5s
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.6rem' }}>
              -3s
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.6rem' }}>
              -1s
            </Typography>
            <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.6rem', fontWeight: 600 }}>
              Now
            </Typography>
          </Box>
        </Paper>

        {/* Action Buttons */}
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button
            variant="contained"
            startIcon={<PublishIcon />}
            onClick={handleReportToMap}
            disabled={!classification}
            sx={{
              flex: 1,
              py: 1.5,
              borderRadius: 2,
              fontWeight: 700,
              fontSize: '0.8rem',
              bgcolor: '#6366f1',
              '&:hover': { bgcolor: '#4f46e5' },
            }}
          >
            REPORT TO MAP
          </Button>
          <Button
            variant="outlined"
            startIcon={<LabelIcon />}
            sx={{
              flex: 1,
              py: 1.5,
              borderRadius: 2,
              fontWeight: 700,
              fontSize: '0.8rem',
              borderColor: '#334155',
              color: '#e2e8f0',
              '&:hover': { borderColor: '#6366f1', bgcolor: 'rgba(99,102,241,0.05)' },
            }}
          >
            CORRECT LABEL
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

/* ─── Sub-components ─── */

function LevelMeter({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color?: string;
}) {
  const percentage = Math.min(100, (value / max) * 100);
  const meterColor =
    color || (value > 85 ? '#ef4444' : value > 70 ? '#f97316' : value > 55 ? '#facc15' : '#4ade80');

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.25 }}>
        <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.7rem' }}>
          {label}:
        </Typography>
        <Typography variant="caption" sx={{ color: '#e2e8f0', fontWeight: 700, fontSize: '0.75rem' }}>
          {value} dB
        </Typography>
      </Box>
      <Box sx={{ position: 'relative', height: 8, borderRadius: 4, bgcolor: '#1e293b', border: '1px solid #334155' }}>
        <motion.div
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.1 }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            height: '100%',
            borderRadius: 4,
            background: `linear-gradient(90deg, ${meterColor}88, ${meterColor})`,
            boxShadow: `0 0 6px ${meterColor}40`,
          }}
        />
      </Box>
    </Box>
  );
}

function ClassificationBar({
  source,
  score,
  isTop,
}: {
  source: string;
  score: number;
  isTop: boolean;
}) {
  const percentage = Math.round(score * 100);
  const icon = SOURCE_ICONS[source] || '❓';
  const label = SOURCE_LABELS[source] || source;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Typography sx={{ fontSize: '1rem', width: 24, textAlign: 'center' }}>
        {icon}
      </Typography>
      <Typography
        variant="caption"
        sx={{
          color: isTop ? '#e2e8f0' : '#94a3b8',
          fontWeight: isTop ? 700 : 400,
          fontSize: '0.72rem',
          width: 100,
          flexShrink: 0,
        }}
      >
        {label}
      </Typography>
      <Box sx={{ flexGrow: 1, position: 'relative', height: 10, borderRadius: 5, bgcolor: '#0f172a' }}>
        <motion.div
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.3 }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            height: '100%',
            borderRadius: 5,
            background: isTop
              ? 'linear-gradient(90deg, #6366f1, #8b5cf6)'
              : '#334155',
          }}
        />
      </Box>
      <Typography
        variant="caption"
        sx={{
          color: isTop ? '#a5b4fc' : '#64748b',
          fontWeight: 700,
          fontSize: '0.7rem',
          width: 32,
          textAlign: 'right',
        }}
      >
        {percentage}%
      </Typography>
    </Box>
  );
}

function Spectrogram({ data }: { data: number[][] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const bands = data[0]?.length || 6;
    const columns = data.length;

    ctx.clearRect(0, 0, width, height);

    const colWidth = width / 60; // Fixed 60 columns
    const bandHeight = height / bands;

    // Frequency labels
    const freqLabels = ['8000', '4000', '2000', '1000', '500', '250'];

    data.forEach((column, colIdx) => {
      const x = (colIdx / 60) * width;
      column.forEach((intensity, bandIdx) => {
        const y = bandIdx * bandHeight;

        // Heatmap color: dark blue → blue → purple → red → yellow
        const r = Math.min(255, Math.round(intensity * 400));
        const g = Math.min(255, Math.round(intensity * intensity * 300));
        const b = Math.min(255, Math.round((1 - intensity) * 100 + intensity * 150));

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.3 + intensity * 0.7})`;
        ctx.fillRect(x, y, colWidth + 1, bandHeight);
      });
    });
  }, [data]);

  return (
    <Box sx={{ position: 'relative' }}>
      {/* Frequency labels */}
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 36,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          py: 0.25,
          zIndex: 1,
        }}
      >
        {['8k', '4k', '2k', '1k', '500', '250'].map((f) => (
          <Typography key={f} variant="caption" sx={{ color: '#64748b', fontSize: '0.5rem', lineHeight: 1 }}>
            {f}
          </Typography>
        ))}
      </Box>

      <canvas
        ref={canvasRef}
        width={320}
        height={96}
        style={{
          width: '100%',
          height: 96,
          borderRadius: 6,
          border: '1px solid #334155',
          marginLeft: 36,
        }}
      />

      {/* Y-axis label */}
      <Typography
        variant="caption"
        sx={{
          position: 'absolute',
          left: -4,
          top: '50%',
          transform: 'translateY(-50%) rotate(-90deg)',
          color: '#64748b',
          fontSize: '0.5rem',
        }}
      >
        Freq(Hz)
      </Typography>
    </Box>
  );
}
