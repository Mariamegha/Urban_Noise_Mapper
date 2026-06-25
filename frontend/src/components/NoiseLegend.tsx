import React from 'react';
import { Box, Typography, Paper } from '@mui/material';

interface LegendItem {
  color: string;
  label: string;
  description: string;
  range: string;
}

const LEGEND_ITEMS: LegendItem[] = [
  { color: '#4ade80', label: '🟢', description: 'Quiet', range: '<40dB' },
  { color: '#facc15', label: '🟡', description: 'Moderate', range: '40-60dB' },
  { color: '#f97316', label: '🟠', description: 'Loud', range: '60-80dB' },
  { color: '#ef4444', label: '🔴', description: 'Dangerous', range: '>80dB' },
];

export function NoiseLegend() {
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
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        {LEGEND_ITEMS.map((item) => (
          <Box
            key={item.range}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              flex: 1,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.25 }}>
              <Box
                sx={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  bgcolor: item.color,
                  boxShadow: `0 0 6px ${item.color}80`,
                }}
              />
              <Typography
                variant="caption"
                sx={{ color: '#e2e8f0', fontWeight: 600, fontSize: '0.7rem' }}
              >
                {item.range}
              </Typography>
            </Box>
            <Typography
              variant="caption"
              sx={{ color: '#94a3b8', fontSize: '0.6rem' }}
            >
              {item.description}
            </Typography>
          </Box>
        ))}
      </Box>

      {/* Gradient bar */}
      <Box
        sx={{
          mt: 1,
          height: 3,
          borderRadius: 2,
          background: 'linear-gradient(90deg, #4ade80, #facc15, #f97316, #ef4444)',
          opacity: 0.8,
        }}
      />
    </Paper>
  );
}
