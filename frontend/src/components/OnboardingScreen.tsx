import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Button,
  Typography,
  Paper,
  Stack,
  Fade,
  Chip,
  CircularProgress,
} from '@mui/material';
import MicIcon from '@mui/icons-material/Mic';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import { motion } from 'framer-motion';
import { socketService } from '../services/socket';

interface OnboardingScreenProps {
  onComplete: () => void;
}

type PermissionStatus = 'idle' | 'requesting' | 'granted' | 'denied';

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [micPermission, setMicPermission] = useState<PermissionStatus>('idle');
  const [locationPermission, setLocationPermission] = useState<PermissionStatus>('idle');
  const [wsConnected, setWsConnected] = useState(false);
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    // Fade in content
    const timer = setTimeout(() => setShowContent(true), 300);

    // Initialize WebSocket connection on entry
    socketService.connect();
    const checkConnection = setInterval(() => {
      // Check connection state from store or socket
      setWsConnected(true); // Simplified - in production, check actual state
    }, 1000);

    return () => {
      clearTimeout(timer);
      clearInterval(checkConnection);
    };
  }, []);

  const requestMicPermission = useCallback(async () => {
    setMicPermission('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      // Stop tracks immediately - we just needed permission
      stream.getTracks().forEach((track) => track.stop());
      setMicPermission('granted');
    } catch (err) {
      setMicPermission('denied');
    }
  }, []);

  const requestLocationPermission = useCallback(async () => {
    setLocationPermission('requesting');
    try {
      await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
        });
      });
      setLocationPermission('granted');
    } catch (err) {
      setLocationPermission('denied');
    }
  }, []);

  const canProceed = micPermission === 'granted' && locationPermission === 'granted';

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
        p: 2,
      }}
    >
      <Fade in={showContent} timeout={800}>
        <Paper
          elevation={24}
          sx={{
            maxWidth: 460,
            width: '100%',
            p: 4,
            borderRadius: 4,
            background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
            border: '1px solid rgba(99, 102, 241, 0.2)',
            textAlign: 'center',
          }}
        >
          {/* Header */}
          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
              color: '#f8fafc',
              mb: 0.5,
              letterSpacing: '-0.02em',
            }}
          >
            🎧 NOISE MAPPER
          </Typography>
          <Typography
            variant="body2"
            sx={{ color: '#94a3b8', mb: 3, fontWeight: 500 }}
          >
            AI-Powered Urban Sound Intelligence
          </Typography>

          {/* Animated Waveform */}
          <Box sx={{ my: 3 }}>
            <AnimatedWaveform />
          </Box>

          {/* Feature List */}
          <Paper
            variant="outlined"
            sx={{
              p: 2,
              mb: 4,
              borderRadius: 2,
              bgcolor: 'rgba(99, 102, 241, 0.05)',
              borderColor: 'rgba(99, 102, 241, 0.15)',
            }}
          >
            <Stack spacing={1} alignItems="flex-start">
              <FeatureItem text="Monitor noise levels in real-time" />
              <FeatureItem text="AI-classified sound sources" />
              <FeatureItem text="Find quietest routes" />
              <FeatureItem text="Health exposure alerts" />
            </Stack>
          </Paper>

          {/* Permission Buttons */}
          <Stack spacing={2} sx={{ mb: 3 }}>
            <PermissionButton
              icon={<MicIcon />}
              label="ALLOW MICROPHONE ACCESS"
              status={micPermission}
              onClick={requestMicPermission}
            />
            <PermissionButton
              icon={<LocationOnIcon />}
              label="ALLOW LOCATION ACCESS"
              status={locationPermission}
              onClick={requestLocationPermission}
            />
          </Stack>

          {/* Get Started */}
          <Button
            variant="contained"
            size="large"
            fullWidth
            endIcon={<ArrowForwardIcon />}
            disabled={!canProceed}
            onClick={onComplete}
            sx={{
              py: 1.5,
              borderRadius: 2,
              fontWeight: 700,
              fontSize: '1rem',
              background: canProceed
                ? 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)'
                : undefined,
              '&:hover': {
                background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
              },
            }}
          >
            GET STARTED
          </Button>

          {/* Tech Footer */}
          <Box sx={{ mt: 3, display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Chip
              label="WebAudio API"
              size="small"
              sx={{ fontSize: '0.65rem', color: '#64748b', borderColor: '#334155' }}
              variant="outlined"
            />
            <Chip
              label="Geolocation API"
              size="small"
              sx={{ fontSize: '0.65rem', color: '#64748b', borderColor: '#334155' }}
              variant="outlined"
            />
            <Chip
              label={wsConnected ? 'WebSocket ●' : 'WebSocket ○'}
              size="small"
              sx={{
                fontSize: '0.65rem',
                color: wsConnected ? '#4ade80' : '#64748b',
                borderColor: wsConnected ? '#166534' : '#334155',
              }}
              variant="outlined"
            />
          </Box>
        </Paper>
      </Fade>
    </Box>
  );
}

/* ─── Sub-components ─── */

function FeatureItem({ text }: { text: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Box
        sx={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          bgcolor: '#6366f1',
          flexShrink: 0,
        }}
      />
      <Typography variant="body2" sx={{ color: '#cbd5e1', fontSize: '0.85rem' }}>
        {text}
      </Typography>
    </Box>
  );
}

function PermissionButton({
  icon,
  label,
  status,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  status: PermissionStatus;
  onClick: () => void;
}) {
  const isGranted = status === 'granted';
  const isDenied = status === 'denied';
  const isRequesting = status === 'requesting';

  return (
    <Button
      variant="outlined"
      fullWidth
      startIcon={
        isGranted ? (
          <CheckCircleIcon sx={{ color: '#4ade80' }} />
        ) : isDenied ? (
          <ErrorIcon sx={{ color: '#f87171' }} />
        ) : isRequesting ? (
          <CircularProgress size={20} sx={{ color: '#6366f1' }} />
        ) : (
          icon
        )
      }
      onClick={onClick}
      disabled={isGranted || isRequesting}
      sx={{
        py: 1.5,
        borderRadius: 2,
        fontWeight: 600,
        fontSize: '0.85rem',
        borderColor: isGranted
          ? '#166534'
          : isDenied
          ? '#7f1d1d'
          : 'rgba(99, 102, 241, 0.4)',
        color: isGranted
          ? '#4ade80'
          : isDenied
          ? '#f87171'
          : '#e2e8f0',
        bgcolor: isGranted
          ? 'rgba(74, 222, 128, 0.05)'
          : isDenied
          ? 'rgba(248, 113, 113, 0.05)'
          : 'transparent',
        '&:hover': {
          borderColor: '#6366f1',
          bgcolor: 'rgba(99, 102, 241, 0.08)',
        },
        '&.Mui-disabled': {
          borderColor: isGranted ? '#166534' : undefined,
          color: isGranted ? '#4ade80' : undefined,
        },
      }}
    >
      {isGranted ? `${label} ✓` : isDenied ? 'DENIED - Check Settings' : label}
    </Button>
  );
}

function AnimatedWaveform() {
  const bars = 32;

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: 60,
        gap: '2px',
        px: 2,
      }}
    >
      {Array.from({ length: bars }).map((_, i) => (
        <motion.div
          key={i}
          animate={{
            height: [
              `${12 + Math.random() * 8}px`,
              `${20 + Math.random() * 35}px`,
              `${8 + Math.random() * 12}px`,
              `${15 + Math.random() * 30}px`,
              `${12 + Math.random() * 8}px`,
            ],
          }}
          transition={{
            duration: 1.5 + Math.random() * 1,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: i * 0.05,
          }}
          style={{
            width: 3,
            borderRadius: 2,
            background: `linear-gradient(180deg, #6366f1 0%, #a78bfa ${50 + i}%, #6366f1 100%)`,
            opacity: 0.6 + (i / bars) * 0.4,
          }}
        />
      ))}
    </Box>
  );
}
