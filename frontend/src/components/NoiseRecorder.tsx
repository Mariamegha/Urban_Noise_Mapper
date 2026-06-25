import React, { useState } from 'react';
import {
  Box,
  Button,
  Typography,
  CircularProgress,
  Chip,
  Paper,
} from '@mui/material';
import MicIcon from '@mui/icons-material/Mic';
import StopIcon from '@mui/icons-material/Stop';
import { motion } from 'framer-motion';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { useNoiseStore } from '../store/useNoiseStore';
import { noiseApi } from '../services/api';
import { AudioClassification } from '../types';

export function NoiseRecorder() {
  const { isRecording, audioLevel, duration, startRecording, stopRecording, classifyAudio } =
    useAudioRecorder();
  const [classification, setClassification] = useState<AudioClassification | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleStartRecording = async () => {
    setClassification(null);
    await startRecording();
  };

  const handleStopRecording = async () => {
    const blob = await stopRecording();
    if (!blob) return;

    setIsProcessing(true);
    try {
      const result = await classifyAudio(blob);
      setClassification(result);

      // Auto-submit if confidence is high enough
      if (result && result.confidence > 0.7) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            await noiseApi.submitReading({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              noiseLevel: result.noiseLevel,
              source: result.source,
              audioBlob: blob,
            });
          },
          (err) => console.error('Geolocation error:', err)
        );
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <Paper
      elevation={3}
      sx={{ p: 3, borderRadius: 2, textAlign: 'center' }}
    >
      <Typography variant="h6" gutterBottom>
        Record Noise
      </Typography>

      {/* Audio Level Indicator */}
      <Box sx={{ position: 'relative', display: 'inline-flex', my: 2 }}>
        <motion.div
          animate={isRecording ? { scale: [1, 1.1, 1] } : {}}
          transition={{ repeat: Infinity, duration: 1 }}
        >
          <CircularProgress
            variant="determinate"
            value={audioLevel}
            size={120}
            thickness={4}
            color={audioLevel > 85 ? 'error' : audioLevel > 70 ? 'warning' : 'primary'}
          />
        </motion.div>
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
          }}
        >
          <Typography variant="h4" fontWeight="bold">
            {isRecording ? `${audioLevel}` : '--'}
          </Typography>
          <Typography variant="caption">dB</Typography>
        </Box>
      </Box>

      {isRecording && (
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Recording: {formatDuration(duration)}
        </Typography>
      )}

      {/* Record Button */}
      <Box sx={{ mt: 2 }}>
        {!isRecording ? (
          <Button
            variant="contained"
            color="primary"
            size="large"
            startIcon={<MicIcon />}
            onClick={handleStartRecording}
            disabled={isProcessing}
            aria-label="Start recording noise"
          >
            Start Recording
          </Button>
        ) : (
          <Button
            variant="contained"
            color="error"
            size="large"
            startIcon={<StopIcon />}
            onClick={handleStopRecording}
            aria-label="Stop recording"
          >
            Stop Recording
          </Button>
        )}
      </Box>

      {/* Processing State */}
      {isProcessing && (
        <Box sx={{ mt: 2 }}>
          <CircularProgress size={24} />
          <Typography variant="body2" sx={{ mt: 1 }}>
            Classifying audio...
          </Typography>
        </Box>
      )}

      {/* Classification Result */}
      {classification && (
        <Box sx={{ mt: 2 }}>
          <Chip
            label={`${classification.source} (${Math.round(classification.confidence * 100)}%)`}
            color="success"
            sx={{ mr: 1 }}
          />
          <Chip label={`${classification.noiseLevel} dB`} variant="outlined" />
        </Box>
      )}
    </Paper>
  );
}
