import React, { useState, useMemo } from 'react';
import {
  Box,
  Typography,
  Paper,
  IconButton,
  Button,
  Chip,
  Stack,
  Menu,
  MenuItem,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import ShareIcon from '@mui/icons-material/Share';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { motion } from 'framer-motion';

interface StatsDashboardProps {
  onBack: () => void;
}

type TimeRange = 'today' | 'week' | 'month';

// Demo data: 24-hour noise pattern
const HOURLY_DATA = [
  { hour: '12AM', db: 35 }, { hour: '1', db: 32 }, { hour: '2', db: 30 },
  { hour: '3', db: 30 }, { hour: '4', db: 32 }, { hour: '5', db: 38 },
  { hour: '6', db: 52 }, { hour: '7', db: 65 }, { hour: '8', db: 78 },
  { hour: '9', db: 82 }, { hour: '10', db: 75 }, { hour: '11', db: 70 },
  { hour: '12PM', db: 72 }, { hour: '1', db: 68 }, { hour: '2', db: 65 },
  { hour: '3', db: 67 }, { hour: '4', db: 72 }, { hour: '5', db: 80 },
  { hour: '6', db: 85 }, { hour: '7', db: 78 }, { hour: '8', db: 68 },
  { hour: '9', db: 60 }, { hour: '10', db: 50 }, { hour: '11', db: 42 },
];

// Source breakdown
const SOURCE_DATA = [
  { source: 'Traffic', icon: '🚗', percent: 62, color: '#6366f1' },
  { source: 'Honking', icon: '📯', percent: 18, color: '#8b5cf6' },
  { source: 'Construction', icon: '🏗️', percent: 12, color: '#a78bfa' },
  { source: 'Industrial', icon: '🏭', percent: 5, color: '#c4b5fd' },
  { source: 'Other', icon: '🎵', percent: 3, color: '#e9d5ff' },
];

// Weekly trend
const WEEKLY_DATA = [
  { day: 'Mon', db: 72, active: true },
  { day: 'Tue', db: 68, active: true },
  { day: 'Wed', db: 75, active: true, isToday: true },
  { day: 'Thu', db: 0, active: false },
  { day: 'Fri', db: 0, active: false },
  { day: 'Sat', db: 0, active: false },
  { day: 'Sun', db: 0, active: false },
];

export function StatsDashboard({ onBack }: StatsDashboardProps) {
  const [timeRange, setTimeRange] = useState<TimeRange>('week');
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleTimeMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleTimeMenuClose = (range?: TimeRange) => {
    if (range) setTimeRange(range);
    setAnchorEl(null);
  };

  const timeRangeLabel =
    timeRange === 'today' ? 'Today' : timeRange === 'week' ? 'This Week' : 'This Month';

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
          NOISE STATISTICS
        </Typography>
        <Chip
          icon={<CalendarTodayIcon sx={{ fontSize: 14 }} />}
          label={timeRangeLabel}
          size="small"
          onClick={handleTimeMenuOpen}
          sx={{
            bgcolor: 'rgba(99, 102, 241, 0.1)',
            color: '#a5b4fc',
            borderColor: 'rgba(99, 102, 241, 0.3)',
            fontSize: '0.7rem',
            cursor: 'pointer',
          }}
          variant="outlined"
        />
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => handleTimeMenuClose()}
          PaperProps={{
            sx: { bgcolor: '#1e293b', border: '1px solid #334155' },
          }}
        >
          <MenuItem onClick={() => handleTimeMenuClose('today')} sx={{ color: '#e2e8f0', fontSize: '0.85rem' }}>
            Today
          </MenuItem>
          <MenuItem onClick={() => handleTimeMenuClose('week')} sx={{ color: '#e2e8f0', fontSize: '0.85rem' }}>
            This Week
          </MenuItem>
          <MenuItem onClick={() => handleTimeMenuClose('month')} sx={{ color: '#e2e8f0', fontSize: '0.85rem' }}>
            This Month
          </MenuItem>
        </Menu>
      </Box>

      {/* Scrollable Content */}
      <Box sx={{ flexGrow: 1, overflow: 'auto', p: 2 }}>
        {/* Exposure Summary Cards */}
        <ExposureSummary />

        {/* 24-Hour Pattern Chart */}
        <Paper
          sx={{
            p: 2,
            mt: 2,
            borderRadius: 2,
            bgcolor: '#1e293b',
            border: '1px solid #334155',
          }}
        >
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, mb: 1.5, display: 'block' }}>
            24-HOUR NOISE PATTERN (Your Area)
          </Typography>

          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={HOURLY_DATA} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="noiseGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis
                dataKey="hour"
                tick={{ fontSize: 9, fill: '#64748b' }}
                axisLine={{ stroke: '#334155' }}
                tickLine={false}
                interval={2}
              />
              <YAxis
                domain={[20, 100]}
                tick={{ fontSize: 9, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: 8,
                  fontSize: 12,
                  color: '#e2e8f0',
                }}
                labelStyle={{ color: '#94a3b8' }}
                formatter={(value: number) => [`${value} dB`, 'Noise']}
              />
              {/* WHO threshold line */}
              <ReferenceLine
                y={70}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{
                  value: 'WHO limit (70dB)',
                  position: 'right',
                  fill: '#f59e0b',
                  fontSize: 9,
                }}
              />
              <ReferenceLine
                y={85}
                stroke="#ef4444"
                strokeDasharray="4 4"
                label={{
                  value: 'Danger (85dB)',
                  position: 'right',
                  fill: '#ef4444',
                  fontSize: 9,
                }}
              />
              <Area
                type="monotone"
                dataKey="db"
                stroke="#6366f1"
                strokeWidth={2}
                fill="url(#noiseGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </Paper>

        {/* Source Breakdown */}
        <Paper
          sx={{
            p: 2,
            mt: 2,
            borderRadius: 2,
            bgcolor: '#1e293b',
            border: '1px solid #334155',
          }}
        >
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, mb: 1.5, display: 'block' }}>
            NOISE SOURCE BREAKDOWN (AI Classified)
          </Typography>

          <Stack spacing={1.2}>
            {SOURCE_DATA.map((item) => (
              <SourceBar key={item.source} {...item} />
            ))}
          </Stack>
        </Paper>

        {/* Weekly Trend */}
        <Paper
          sx={{
            p: 2,
            mt: 2,
            borderRadius: 2,
            bgcolor: '#1e293b',
            border: '1px solid #334155',
          }}
        >
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, mb: 1.5, display: 'block' }}>
            WEEKLY TREND
          </Typography>

          <Stack spacing={1}>
            {WEEKLY_DATA.map((item) => (
              <WeeklyBar key={item.day} {...item} />
            ))}
          </Stack>
        </Paper>

        {/* Action Buttons */}
        <Box sx={{ display: 'flex', gap: 1.5, mt: 2, pb: 2 }}>
          <Button
            variant="outlined"
            startIcon={<FileDownloadIcon />}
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
            EXPORT REPORT
          </Button>
          <Button
            variant="outlined"
            startIcon={<ShareIcon />}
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
            SHARE STATS
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

/* ─── Exposure Summary Cards ─── */

function ExposureSummary() {
  const cards = [
    {
      title: 'Today\nExposure',
      value: '4.2 hrs',
      status: 'HIGH',
      statusColor: '#f59e0b',
      statusIcon: '⚠️',
    },
    {
      title: 'Avg dB\nExposure',
      value: '67 dB',
      status: 'MOD',
      statusColor: '#facc15',
      statusIcon: '🟡',
    },
    {
      title: 'Time in\nDanger',
      value: '38 min',
      status: 'RISK',
      statusColor: '#ef4444',
      statusIcon: '🔴',
    },
  ];

  return (
    <Paper
      sx={{
        p: 2,
        borderRadius: 2,
        bgcolor: '#1e293b',
        border: '1px solid #334155',
      }}
    >
      <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, mb: 1.5, display: 'block' }}>
        YOUR EXPOSURE SUMMARY
      </Typography>

      <Box sx={{ display: 'flex', gap: 1.5 }}>
        {cards.map((card) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            style={{ flex: 1 }}
          >
            <Paper
              elevation={0}
              sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: '#0f172a',
                border: '1px solid #334155',
                textAlign: 'center',
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  color: '#94a3b8',
                  fontSize: '0.6rem',
                  display: 'block',
                  lineHeight: 1.3,
                  mb: 0.5,
                  whiteSpace: 'pre-line',
                }}
              >
                {card.title}
              </Typography>
              <Typography
                variant="h6"
                sx={{
                  color: '#e2e8f0',
                  fontWeight: 800,
                  fontSize: '1rem',
                  lineHeight: 1.2,
                  mb: 0.5,
                }}
              >
                {card.value}
              </Typography>
              <Chip
                label={`${card.statusIcon} ${card.status}`}
                size="small"
                sx={{
                  height: 20,
                  fontSize: '0.6rem',
                  fontWeight: 700,
                  bgcolor: `${card.statusColor}15`,
                  color: card.statusColor,
                  border: `1px solid ${card.statusColor}40`,
                }}
              />
            </Paper>
          </motion.div>
        ))}
      </Box>
    </Paper>
  );
}

/* ─── Source Bar ─── */

function SourceBar({
  source,
  icon,
  percent,
  color,
}: {
  source: string;
  icon: string;
  percent: number;
  color: string;
}) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Typography sx={{ fontSize: '1rem', width: 24, textAlign: 'center' }}>
        {icon}
      </Typography>
      <Typography
        variant="caption"
        sx={{ color: '#cbd5e1', fontWeight: 500, fontSize: '0.75rem', width: 90, flexShrink: 0 }}
      >
        {source}
      </Typography>
      <Box sx={{ flexGrow: 1, position: 'relative', height: 12, borderRadius: 6, bgcolor: '#0f172a' }}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            height: '100%',
            borderRadius: 6,
            background: `linear-gradient(90deg, ${color}88, ${color})`,
          }}
        />
      </Box>
      <Typography
        variant="caption"
        sx={{ color: '#a5b4fc', fontWeight: 700, fontSize: '0.75rem', width: 32, textAlign: 'right' }}
      >
        {percent}%
      </Typography>
    </Box>
  );
}

/* ─── Weekly Bar ─── */

function WeeklyBar({
  day,
  db,
  active,
  isToday,
}: {
  day: string;
  db: number;
  active: boolean;
  isToday?: boolean;
}) {
  const percentage = active ? (db / 100) * 100 : 0;

  const getBarColor = (level: number) => {
    if (level >= 80) return '#ef4444';
    if (level >= 70) return '#f97316';
    if (level >= 60) return '#facc15';
    return '#4ade80';
  };

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Typography
        variant="caption"
        sx={{
          color: isToday ? '#e2e8f0' : '#94a3b8',
          fontWeight: isToday ? 700 : 400,
          fontSize: '0.75rem',
          width: 28,
        }}
      >
        {day}
      </Typography>
      <Box sx={{ flexGrow: 1, position: 'relative', height: 14, borderRadius: 7, bgcolor: '#0f172a' }}>
        {active ? (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              height: '100%',
              borderRadius: 7,
              background: `linear-gradient(90deg, ${getBarColor(db)}88, ${getBarColor(db)})`,
            }}
          />
        ) : (
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              borderRadius: 7,
              bgcolor: '#1e293b',
            }}
          />
        )}
      </Box>
      <Typography
        variant="caption"
        sx={{
          color: active ? '#e2e8f0' : '#475569',
          fontWeight: active ? 600 : 400,
          fontSize: '0.7rem',
          width: 40,
          textAlign: 'right',
        }}
      >
        {active ? `${db}dB` : '--'}
      </Typography>
      {isToday && (
        <Typography variant="caption" sx={{ color: '#6366f1', fontSize: '0.6rem', fontWeight: 600 }}>
          ← Today
        </Typography>
      )}
    </Box>
  );
}
