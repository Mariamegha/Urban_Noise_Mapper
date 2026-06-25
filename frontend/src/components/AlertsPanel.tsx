import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  IconButton,
  Button,
  Chip,
  Stack,
  Switch,
  Slider,
  Select,
  MenuItem,
  Divider,
  LinearProgress,
  Collapse,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import RouteIcon from '@mui/icons-material/Route';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { motion, AnimatePresence } from 'framer-motion';

interface AlertsPanelProps {
  onBack: () => void;
  onFindQuietSpot?: () => void;
}

interface AlertItem {
  id: string;
  severity: 'danger' | 'warning' | 'info';
  title: string;
  noiseLevel: number;
  source: string;
  duration: string;
  time: string;
  status: 'active' | 'resolved' | 'dismissed';
  action?: string;
  recommendation?: string;
}

interface AlertSetting {
  id: string;
  label: string;
  icon: string;
  enabled: boolean;
}

const ACTIVE_ALERT: AlertItem = {
  id: 'alert-active-1',
  severity: 'danger',
  title: 'HIGH NOISE EXPOSURE WARNING',
  noiseLevel: 87,
  source: '🏗️ Construction (AI Classified)',
  duration: '45 minutes',
  time: 'Now',
  status: 'active',
  recommendation: 'Move indoors or use noise-canceling headphones',
};

const ALERT_HISTORY: AlertItem[] = [
  {
    id: 'alert-2',
    severity: 'warning',
    title: 'Moderate noise spike',
    noiseLevel: 72,
    source: 'Traffic',
    duration: '12 min',
    time: '11:30 AM',
    status: 'resolved',
  },
  {
    id: 'alert-3',
    severity: 'danger',
    title: 'Dangerous levels detected',
    noiseLevel: 91,
    source: 'Construction',
    duration: '8 min',
    time: '9:15 AM',
    status: 'dismissed',
    action: 'Moved to quieter area',
  },
  {
    id: 'alert-4',
    severity: 'warning',
    title: 'Moderate',
    noiseLevel: 68,
    source: 'Traffic rush hour',
    duration: '25 min',
    time: 'Yesterday 5:45 PM',
    status: 'resolved',
    action: 'Auto-resolved',
  },
];

const DEFAULT_SETTINGS: AlertSetting[] = [
  { id: 'dangerous', label: 'Dangerous (>85dB)', icon: '🔔', enabled: true },
  { id: 'prolonged', label: 'Prolonged exposure', icon: '🔔', enabled: true },
  { id: 'spike', label: 'Area noise spike', icon: '🔔', enabled: true },
  { id: 'quiet-hour', label: 'Quiet hour violation', icon: '🔔', enabled: false },
];

export function AlertsPanel({ onBack, onFindQuietSpot }: AlertsPanelProps) {
  const [settings, setSettings] = useState<AlertSetting[]>(DEFAULT_SETTINGS);
  const [threshold, setThreshold] = useState<number>(80);
  const [checkInterval, setCheckInterval] = useState<number>(30);
  const [activeAlertDismissed, setActiveAlertDismissed] = useState(false);
  const [expandedHistory, setExpandedHistory] = useState(true);
  const [expandedSettings, setExpandedSettings] = useState(true);

  const handleToggleSetting = (id: string) => {
    setSettings((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
    );
  };

  const activeAlerts = activeAlertDismissed ? 2 : 3;

  // WHO guideline progress: 87dB exposed for 45 min vs limit of 75dB for 1 hr
  const whoProgress = 87; // simplified percentage

  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#0f172a',
        overflow: 'hidden',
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
          flexShrink: 0,
        }}
      >
        <IconButton onClick={onBack} sx={{ color: '#e2e8f0', mr: 1 }}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#e2e8f0', flexGrow: 1 }}>
          ALERTS & SAFETY
        </Typography>
        <Chip
          icon={<NotificationsActiveIcon sx={{ fontSize: 14 }} />}
          label={`Active: ${activeAlerts}`}
          size="small"
          sx={{
            bgcolor: 'rgba(239, 68, 68, 0.1)',
            color: '#f87171',
            borderColor: 'rgba(239, 68, 68, 0.3)',
            fontSize: '0.7rem',
            fontWeight: 600,
          }}
          variant="outlined"
        />
      </Box>

      {/* Scrollable content */}
      <Box sx={{ flexGrow: 1, overflow: 'auto', p: 2 }}>
        {/* Active Alert (prominent) */}
        <AnimatePresence>
          {!activeAlertDismissed && (
            <motion.div
              initial={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
            >
              <ActiveAlertCard
                alert={ACTIVE_ALERT}
                whoProgress={whoProgress}
                onDismiss={() => setActiveAlertDismissed(true)}
                onFindQuietSpot={onFindQuietSpot}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Alert History */}
        <Paper
          sx={{
            mt: 2,
            borderRadius: 2,
            bgcolor: '#1e293b',
            border: '1px solid #334155',
            overflow: 'hidden',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              px: 2,
              py: 1.5,
              cursor: 'pointer',
            }}
            onClick={() => setExpandedHistory(!expandedHistory)}
          >
            <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, flexGrow: 1 }}>
              ALERT HISTORY
            </Typography>
            <IconButton size="small" sx={{ color: '#64748b' }}>
              {expandedHistory ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
            </IconButton>
          </Box>

          <Collapse in={expandedHistory}>
            <Box sx={{ px: 2, pb: 2 }}>
              <Stack spacing={1.5} divider={<Divider sx={{ borderColor: '#334155' }} />}>
                {ALERT_HISTORY.map((alert) => (
                  <HistoryItem key={alert.id} alert={alert} />
                ))}
              </Stack>
            </Box>
          </Collapse>
        </Paper>

        {/* Alert Settings */}
        <Paper
          sx={{
            mt: 2,
            mb: 2,
            borderRadius: 2,
            bgcolor: '#1e293b',
            border: '1px solid #334155',
            overflow: 'hidden',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              px: 2,
              py: 1.5,
              cursor: 'pointer',
            }}
            onClick={() => setExpandedSettings(!expandedSettings)}
          >
            <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, flexGrow: 1 }}>
              ALERT SETTINGS
            </Typography>
            <IconButton size="small" sx={{ color: '#64748b' }}>
              {expandedSettings ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
            </IconButton>
          </Box>

          <Collapse in={expandedSettings}>
            <Box sx={{ px: 2, pb: 2 }}>
              {/* Toggle switches */}
              <Stack spacing={1}>
                {settings.map((setting) => (
                  <Box
                    key={setting.id}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography sx={{ fontSize: '0.85rem' }}>{setting.icon}</Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          color: setting.enabled ? '#e2e8f0' : '#64748b',
                          fontSize: '0.8rem',
                        }}
                      >
                        {setting.label}
                      </Typography>
                    </Box>
                    <Switch
                      checked={setting.enabled}
                      onChange={() => handleToggleSetting(setting.id)}
                      size="small"
                      sx={{
                        '& .MuiSwitch-switchBase.Mui-checked': {
                          color: '#6366f1',
                        },
                        '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                          backgroundColor: '#6366f1',
                        },
                        '& .MuiSwitch-track': {
                          backgroundColor: '#334155',
                        },
                      }}
                    />
                  </Box>
                ))}
              </Stack>

              <Divider sx={{ my: 2, borderColor: '#334155' }} />

              {/* Threshold Slider */}
              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.75rem' }}>
                    Threshold:
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#e2e8f0', fontWeight: 700, fontSize: '0.75rem' }}>
                    {threshold} dB
                  </Typography>
                </Box>
                <Slider
                  value={threshold}
                  min={50}
                  max={100}
                  onChange={(_, val) => setThreshold(val as number)}
                  aria-label="Alert threshold"
                  sx={{
                    color: '#6366f1',
                    height: 4,
                    '& .MuiSlider-thumb': {
                      width: 14,
                      height: 14,
                      bgcolor: '#fff',
                      border: '2px solid #6366f1',
                    },
                    '& .MuiSlider-rail': { bgcolor: '#334155', opacity: 1 },
                  }}
                />
              </Box>

              {/* Check Interval */}
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1 }}>
                <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.75rem' }}>
                  Check interval:
                </Typography>
                <Select
                  value={checkInterval}
                  onChange={(e) => setCheckInterval(e.target.value as number)}
                  size="small"
                  sx={{
                    minWidth: 140,
                    fontSize: '0.75rem',
                    color: '#e2e8f0',
                    '& .MuiOutlinedInput-notchedOutline': { borderColor: '#334155' },
                    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#6366f1' },
                    '& .MuiSvgIcon-root': { color: '#94a3b8' },
                  }}
                >
                  <MenuItem value={10} sx={{ fontSize: '0.8rem' }}>Every 10 seconds</MenuItem>
                  <MenuItem value={30} sx={{ fontSize: '0.8rem' }}>Every 30 seconds</MenuItem>
                  <MenuItem value={60} sx={{ fontSize: '0.8rem' }}>Every 1 minute</MenuItem>
                  <MenuItem value={300} sx={{ fontSize: '0.8rem' }}>Every 5 minutes</MenuItem>
                </Select>
              </Box>
            </Box>
          </Collapse>
        </Paper>
      </Box>
    </Box>
  );
}

/* ─── Active Alert Card ─── */

function ActiveAlertCard({
  alert,
  whoProgress,
  onDismiss,
  onFindQuietSpot,
}: {
  alert: AlertItem;
  whoProgress: number;
  onDismiss: () => void;
  onFindQuietSpot?: () => void;
}) {
  return (
    <Paper
      sx={{
        p: 2,
        borderRadius: 2,
        bgcolor: '#1e293b',
        border: '1.5px solid #ef4444',
        boxShadow: '0 0 20px rgba(239, 68, 68, 0.1)',
      }}
    >
      {/* Alert header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
        <Box
          sx={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            bgcolor: '#ef4444',
            boxShadow: '0 0 8px #ef4444',
            animation: 'pulse-dot 1.5s infinite',
            '@keyframes pulse-dot': {
              '0%, 100%': { opacity: 1, transform: 'scale(1)' },
              '50%': { opacity: 0.6, transform: 'scale(1.3)' },
            },
          }}
        />
        <Typography
          variant="body2"
          sx={{ color: '#f87171', fontWeight: 800, fontSize: '0.85rem', letterSpacing: '0.02em' }}
        >
          🔴 {alert.title}
        </Typography>
      </Box>

      {/* Red progress bar accent */}
      <LinearProgress
        variant="determinate"
        value={100}
        sx={{
          mb: 2,
          height: 3,
          borderRadius: 2,
          bgcolor: '#334155',
          '& .MuiLinearProgress-bar': {
            background: 'linear-gradient(90deg, #ef4444, #dc2626)',
          },
        }}
      />

      {/* Alert details */}
      <Stack spacing={0.8} sx={{ mb: 2 }}>
        <DetailRow label="Your area:" value={`${alert.noiseLevel} dB (Unsafe)`} valueColor="#f87171" />
        <DetailRow label="Duration exposed:" value={alert.duration} />
        <DetailRow label="Source:" value={alert.source} />
      </Stack>

      {/* WHO Guideline Box */}
      <Paper
        sx={{
          p: 1.5,
          borderRadius: 1.5,
          bgcolor: '#0f172a',
          border: '1px solid #334155',
          mb: 2,
        }}
      >
        <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.7rem', display: 'block', mb: 0.5 }}>
          WHO Guideline: Max 75dB for 1 hour
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="caption" sx={{ color: '#e2e8f0', fontSize: '0.7rem', fontWeight: 600 }}>
            Your Status:
          </Typography>
          <Box sx={{ flexGrow: 1, position: 'relative', height: 10, borderRadius: 5, bgcolor: '#1e293b' }}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${whoProgress}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                height: '100%',
                borderRadius: 5,
                background:
                  whoProgress > 80
                    ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                    : 'linear-gradient(90deg, #4ade80, #f59e0b)',
              }}
            />
          </Box>
          <Typography
            variant="caption"
            sx={{ color: '#f87171', fontWeight: 700, fontSize: '0.7rem', minWidth: 50 }}
          >
            {whoProgress}% of limit
          </Typography>
        </Box>
      </Paper>

      {/* Recommendation */}
      {alert.recommendation && (
        <Box
          sx={{
            display: 'flex',
            gap: 1,
            mb: 2,
            p: 1.5,
            borderRadius: 1.5,
            bgcolor: 'rgba(99, 102, 241, 0.05)',
            border: '1px solid rgba(99, 102, 241, 0.15)',
          }}
        >
          <Typography sx={{ fontSize: '1rem', lineHeight: 1 }}>💡</Typography>
          <Typography variant="caption" sx={{ color: '#cbd5e1', fontSize: '0.75rem' }}>
            <strong>Recommendation:</strong> {alert.recommendation}
          </Typography>
        </Box>
      )}

      {/* Action Buttons */}
      <Box sx={{ display: 'flex', gap: 1.5 }}>
        <Button
          variant="outlined"
          startIcon={<VolumeOffIcon />}
          onClick={onDismiss}
          sx={{
            flex: 1,
            py: 1,
            borderRadius: 2,
            fontWeight: 700,
            fontSize: '0.75rem',
            borderColor: '#334155',
            color: '#e2e8f0',
            '&:hover': { borderColor: '#64748b', bgcolor: 'rgba(255,255,255,0.02)' },
          }}
        >
          DISMISS
        </Button>
        <Button
          variant="contained"
          startIcon={<RouteIcon />}
          onClick={onFindQuietSpot}
          sx={{
            flex: 1,
            py: 1,
            borderRadius: 2,
            fontWeight: 700,
            fontSize: '0.75rem',
            bgcolor: '#6366f1',
            '&:hover': { bgcolor: '#4f46e5' },
          }}
        >
          FIND QUIET SPOT
        </Button>
      </Box>
    </Paper>
  );
}

/* ─── History Item ─── */

function HistoryItem({ alert }: { alert: AlertItem }) {
  const severityColor = alert.severity === 'danger' ? '#ef4444' : alert.severity === 'warning' ? '#f59e0b' : '#6366f1';
  const severityEmoji = alert.severity === 'danger' ? '🔴' : '🟡';

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
        <Box
          sx={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            bgcolor: severityColor,
            mt: 0.5,
            flexShrink: 0,
          }}
        />
        <Box sx={{ flexGrow: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.7rem' }}>
              {alert.time}
            </Typography>
            <Typography variant="caption" sx={{ color: '#e2e8f0', fontSize: '0.75rem', fontWeight: 600 }}>
              - {alert.title} ({alert.noiseLevel}dB)
            </Typography>
          </Box>
          <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.7rem', display: 'block' }}>
            Source: {alert.source} | Duration: {alert.duration}
          </Typography>
          {alert.action && (
            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.7rem', display: 'block' }}>
              {alert.status === 'resolved' ? 'Status: ' : 'Action taken: '}
              {alert.action}
              {alert.status === 'resolved' && (
                <CheckCircleIcon sx={{ fontSize: 11, color: '#4ade80', ml: 0.5, verticalAlign: 'middle' }} />
              )}
            </Typography>
          )}
          {alert.status === 'resolved' && !alert.action && (
            <Typography variant="caption" sx={{ color: '#4ade80', fontSize: '0.7rem' }}>
              Status: Resolved <CheckCircleIcon sx={{ fontSize: 11, verticalAlign: 'middle' }} />
            </Typography>
          )}
        </Box>
      </Box>
    </Box>
  );
}

/* ─── Detail Row ─── */

function DetailRow({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <Box sx={{ display: 'flex', gap: 1 }}>
      <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.75rem' }}>
        {label}
      </Typography>
      <Typography
        variant="caption"
        sx={{ color: valueColor || '#e2e8f0', fontWeight: 600, fontSize: '0.75rem' }}
      >
        {value}
      </Typography>
    </Box>
  );
}
