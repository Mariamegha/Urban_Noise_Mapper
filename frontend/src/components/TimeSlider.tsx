import React, { useMemo } from 'react';
import { Box, Typography, Slider, Paper, IconButton } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

interface TimeSliderProps {
  value: number; // timestamp in ms
  onChange: (value: number) => void;
}

export function TimeSlider({ value, onChange }: TimeSliderProps) {
  // Define range: 6 AM to 11 PM today
  const { min, max } = useMemo(() => {
    const today = new Date();
    const startOfDay = new Date(today);
    startOfDay.setHours(6, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 0, 0, 0);
    return { min: startOfDay.getTime(), max: endOfDay.getTime() };
  }, []);

  // Clamp value within range
  const clampedValue = Math.max(min, Math.min(max, value));

  const formatTime = (timestamp: number): string => {
    const d = new Date(timestamp);
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  const handleChange = (_: Event, newValue: number | number[]) => {
    onChange(newValue as number);
  };

  const stepBack = () => {
    onChange(Math.max(min, clampedValue - 30 * 60 * 1000)); // -30 min
  };

  const stepForward = () => {
    onChange(Math.min(max, clampedValue + 30 * 60 * 1000)); // +30 min
  };

  const isNow = Math.abs(clampedValue - Date.now()) < 15 * 60 * 1000;

  return (
    <Paper
      elevation={4}
      sx={{
        px: 2,
        py: 1.5,
        borderRadius: 2,
        bgcolor: 'rgba(30, 41, 59, 0.92)',
        backdropFilter: 'blur(12px)',
        border: '1px solid #334155',
      }}
    >
      {/* Time label */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 0.5 }}>
        <Typography
          variant="caption"
          sx={{ color: '#94a3b8', fontWeight: 500, fontSize: '0.7rem' }}
        >
          {isNow ? '● NOW: ' : 'TIME: '}
        </Typography>
        <Typography
          variant="caption"
          sx={{
            color: isNow ? '#4ade80' : '#e2e8f0',
            fontWeight: 700,
            fontSize: '0.8rem',
            ml: 0.5,
          }}
        >
          {formatTime(clampedValue)}
        </Typography>
      </Box>

      {/* Slider with arrow buttons */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <IconButton
          size="small"
          onClick={stepBack}
          sx={{ color: '#94a3b8', p: 0.5 }}
          aria-label="Step back 30 minutes"
        >
          <ChevronLeftIcon fontSize="small" />
        </IconButton>

        <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.65rem', minWidth: 28 }}>
          6AM
        </Typography>

        <Slider
          value={clampedValue}
          min={min}
          max={max}
          onChange={handleChange}
          aria-label="Time of day"
          sx={{
            mx: 1,
            color: '#6366f1',
            height: 4,
            '& .MuiSlider-thumb': {
              width: 14,
              height: 14,
              bgcolor: '#fff',
              border: '2px solid #6366f1',
              boxShadow: '0 0 8px rgba(99, 102, 241, 0.4)',
              '&:hover, &.Mui-focusVisible': {
                boxShadow: '0 0 12px rgba(99, 102, 241, 0.6)',
              },
            },
            '& .MuiSlider-track': {
              background: 'linear-gradient(90deg, #6366f1, #8b5cf6)',
              border: 'none',
            },
            '& .MuiSlider-rail': {
              bgcolor: '#334155',
              opacity: 1,
            },
          }}
        />

        <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.65rem', minWidth: 32 }}>
          11PM
        </Typography>

        <IconButton
          size="small"
          onClick={stepForward}
          sx={{ color: '#94a3b8', p: 0.5 }}
          aria-label="Step forward 30 minutes"
        >
          <ChevronRightIcon fontSize="small" />
        </IconButton>
      </Box>
    </Paper>
  );
}
