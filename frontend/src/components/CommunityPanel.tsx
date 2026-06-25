import React, { useState, useCallback } from 'react';
import {
  Box,
  Typography,
  Paper,
  IconButton,
  Button,
  Chip,
  Stack,
  TextField,
  Divider,
  Avatar,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PeopleIcon from '@mui/icons-material/People';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import MicIcon from '@mui/icons-material/Mic';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import PublishIcon from '@mui/icons-material/Publish';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbDownIcon from '@mui/icons-material/ThumbDown';
import FlagIcon from '@mui/icons-material/Flag';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { motion, AnimatePresence } from 'framer-motion';
import { noiseApi } from '../services/api';
import { NoiseSource } from '../types';

interface CommunityPanelProps {
  onBack: () => void;
}

interface NearbyReport {
  id: string;
  user: string;
  timeAgo: string;
  distance: string;
  source: NoiseSource;
  sourceIcon: string;
  sourceLabel: string;
  noiseLevel: number;
  severity: number; // 1-5
  note: string;
  upvotes: number;
  downvotes: number;
}

interface LeaderboardEntry {
  rank: number;
  medal: string;
  username: string;
  reports: number;
}

const NOISE_TYPES: { id: NoiseSource; icon: string; label: string }[] = [
  { id: 'traffic', icon: '🚗', label: 'Traffic' },
  { id: 'construction', icon: '🏗️', label: 'Constr' },
  { id: 'honking', icon: '📯', label: 'Honk' },
  { id: 'industrial', icon: '🏭', label: 'Indust' },
  { id: 'music', icon: '🎵', label: 'Music' },
  { id: 'siren', icon: '🚨', label: 'Siren' },
  { id: 'animal', icon: '🐕', label: 'Animal' },
];

const SEVERITY_LEVELS = [
  { value: 1, emoji: '😊', label: 'Fine' },
  { value: 2, emoji: '😐', label: 'Okay' },
  { value: 3, emoji: '😟', label: 'Bad' },
  { value: 4, emoji: '😫', label: 'Awful' },
  { value: 5, emoji: '🤯', label: 'Extreme' },
];

const NEARBY_REPORTS: NearbyReport[] = [
  {
    id: 'r1',
    user: 'Anonymous',
    timeAgo: '2h ago',
    distance: '500m away',
    source: 'construction',
    sourceIcon: '🏗️',
    sourceLabel: 'Construction',
    noiseLevel: 84,
    severity: 4,
    note: 'Drilling noise since morning, unbearable',
    upvotes: 12,
    downvotes: 1,
  },
  {
    id: 'r2',
    user: 'User_342',
    timeAgo: '5h ago',
    distance: '1.2km away',
    source: 'honking',
    sourceIcon: '📯',
    sourceLabel: 'Honking',
    noiseLevel: 78,
    severity: 3,
    note: 'Signal junction, constant honking',
    upvotes: 8,
    downvotes: 0,
  },
  {
    id: 'r3',
    user: 'GreenCity_Org',
    timeAgo: '1d ago',
    distance: '800m away',
    source: 'industrial',
    sourceIcon: '🏭',
    sourceLabel: 'Industrial',
    noiseLevel: 92,
    severity: 5,
    note: 'Factory running at night, noise ordinance?',
    upvotes: 34,
    downvotes: 2,
  },
];

const LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, medal: '🥇', username: 'NoiseFighter_BLR', reports: 142 },
  { rank: 2, medal: '🥈', username: 'QuietSeeker', reports: 98 },
  { rank: 3, medal: '🥉', username: 'UrbanEar', reports: 76 },
];

export function CommunityPanel({ onBack }: CommunityPanelProps) {
  const [selectedType, setSelectedType] = useState<NoiseSource | null>(null);
  const [severity, setSeverity] = useState<number>(3);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [location] = useState('Koramangala 4th Block, Bangalore');

  const handleSubmit = useCallback(async () => {
    if (!selectedType) return;

    setIsSubmitting(true);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });

      await noiseApi.submitReading({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        noiseLevel: severity * 20, // rough mapping
        source: selectedType,
      });

      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setSelectedType(null);
        setSeverity(3);
        setNote('');
      }, 2000);
    } catch (err) {
      console.error('Submit failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedType, severity, note]);

  const handleRecordAudio = () => {
    setIsRecording(!isRecording);
    // In production: start/stop MediaRecorder, save 10s clip
    if (isRecording) {
      setTimeout(() => setIsRecording(false), 100);
    }
  };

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
          COMMUNITY REPORTS
        </Typography>
        <Chip
          icon={<PeopleIcon sx={{ fontSize: 14 }} />}
          label="1,247 active"
          size="small"
          sx={{
            bgcolor: 'rgba(99, 102, 241, 0.1)',
            color: '#a5b4fc',
            borderColor: 'rgba(99, 102, 241, 0.3)',
            fontSize: '0.7rem',
          }}
          variant="outlined"
        />
      </Box>

      {/* Scrollable Content */}
      <Box sx={{ flexGrow: 1, overflow: 'auto', p: 2 }}>
        {/* Report Noise Section */}
        <Paper
          sx={{
            p: 2,
            borderRadius: 2,
            bgcolor: '#1e293b',
            border: '1px solid #334155',
          }}
        >
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, mb: 1.5, display: 'block' }}>
            REPORT NOISE
          </Typography>

          {/* Location (auto-detected) */}
          <Paper
            sx={{
              p: 1.5,
              mb: 2,
              borderRadius: 1.5,
              bgcolor: '#0f172a',
              border: '1px solid #334155',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <LocationOnIcon sx={{ fontSize: 16, color: '#6366f1' }} />
            <Box>
              <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.6rem', display: 'block' }}>
                Location: Auto-detected
              </Typography>
              <Typography variant="caption" sx={{ color: '#e2e8f0', fontSize: '0.75rem', fontWeight: 500 }}>
                {location}
              </Typography>
            </Box>
          </Paper>

          {/* Noise Type Selector */}
          <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.7rem', mb: 1, display: 'block' }}>
            Noise Type (select one):
          </Typography>
          <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap', mb: 2 }}>
            {NOISE_TYPES.map((type) => (
              <NoiseTypeChip
                key={type.id}
                {...type}
                selected={selectedType === type.id}
                onSelect={() => setSelectedType(type.id)}
              />
            ))}
          </Box>

          {/* Severity Selector */}
          <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.7rem', mb: 1, display: 'block' }}>
            Severity:
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 2 }}>
            {SEVERITY_LEVELS.map((level) => (
              <Box
                key={level.value}
                onClick={() => setSeverity(level.value)}
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  cursor: 'pointer',
                  opacity: severity === level.value ? 1 : 0.4,
                  transform: severity === level.value ? 'scale(1.2)' : 'scale(1)',
                  transition: 'all 0.2s ease',
                }}
              >
                <Typography sx={{ fontSize: severity === level.value ? '1.5rem' : '1.2rem' }}>
                  {level.emoji}
                </Typography>
                {severity === level.value && (
                  <Box
                    sx={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      bgcolor: '#6366f1',
                      mt: 0.5,
                    }}
                  />
                )}
              </Box>
            ))}
          </Box>

          {/* Note */}
          <TextField
            fullWidth
            size="small"
            multiline
            rows={2}
            placeholder="Add a note (optional)..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            sx={{
              mb: 2,
              '& .MuiOutlinedInput-root': {
                bgcolor: '#0f172a',
                borderRadius: 1.5,
                '& fieldset': { borderColor: '#334155' },
                '&:hover fieldset': { borderColor: '#6366f1' },
                '&.Mui-focused fieldset': { borderColor: '#6366f1' },
              },
              '& .MuiInputBase-input': { color: '#e2e8f0', fontSize: '0.8rem' },
            }}
          />

          {/* Attachments */}
          <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
            <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.7rem', alignSelf: 'center', mr: 0.5 }}>
              📎 Attach:
            </Typography>
            <Button
              variant="outlined"
              size="small"
              startIcon={<MicIcon sx={{ fontSize: 14 }} />}
              onClick={handleRecordAudio}
              sx={{
                borderRadius: 4,
                fontSize: '0.65rem',
                borderColor: isRecording ? '#ef4444' : '#334155',
                color: isRecording ? '#f87171' : '#94a3b8',
                bgcolor: isRecording ? 'rgba(239,68,68,0.05)' : 'transparent',
                '&:hover': { borderColor: '#6366f1' },
              }}
            >
              {isRecording ? '⏹ Stop' : '🎤 Record 10s'}
            </Button>
            <Button
              variant="outlined"
              size="small"
              startIcon={<CameraAltIcon sx={{ fontSize: 14 }} />}
              sx={{
                borderRadius: 4,
                fontSize: '0.65rem',
                borderColor: '#334155',
                color: '#94a3b8',
                '&:hover': { borderColor: '#6366f1' },
              }}
            >
              📷 Photo
            </Button>
          </Box>

          {/* Submit Button */}
          <AnimatePresence mode="wait">
            {submitted ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
              >
                <Button
                  variant="contained"
                  fullWidth
                  disabled
                  sx={{
                    py: 1.2,
                    borderRadius: 2,
                    fontWeight: 700,
                    bgcolor: '#166534 !important',
                    color: '#4ade80 !important',
                  }}
                >
                  ✓ Report Submitted!
                </Button>
              </motion.div>
            ) : (
              <motion.div key="submit" initial={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={<PublishIcon />}
                  onClick={handleSubmit}
                  disabled={!selectedType || isSubmitting}
                  sx={{
                    py: 1.2,
                    borderRadius: 2,
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    bgcolor: '#6366f1',
                    '&:hover': { bgcolor: '#4f46e5' },
                  }}
                >
                  {isSubmitting ? 'SUBMITTING...' : 'SUBMIT REPORT'}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </Paper>

        {/* Nearby Reports */}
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
            NEARBY REPORTS (Last 24 hours)
          </Typography>

          <Stack spacing={0} divider={<Divider sx={{ borderColor: '#334155', my: 1 }} />}>
            {NEARBY_REPORTS.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </Stack>
        </Paper>

        {/* Leaderboard */}
        <Paper
          sx={{
            p: 2,
            mt: 2,
            mb: 2,
            borderRadius: 2,
            bgcolor: '#1e293b',
            border: '1px solid #334155',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
            <EmojiEventsIcon sx={{ fontSize: 16, color: '#facc15' }} />
            <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600 }}>
              TOP CONTRIBUTORS THIS MONTH
            </Typography>
          </Box>

          <Stack spacing={1}>
            {LEADERBOARD.map((entry) => (
              <LeaderboardRow key={entry.rank} {...entry} />
            ))}
            <Divider sx={{ borderColor: '#334155' }} />
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 0.5 }}>
              <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.7rem' }}>
                ...
              </Typography>
              <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.75rem' }}>
                You: <strong style={{ color: '#e2e8f0' }}>#47</strong> (12 reports)
              </Typography>
            </Box>
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
}

/* ─── Noise Type Chip ─── */

function NoiseTypeChip({
  id,
  icon,
  label,
  selected,
  onSelect,
}: {
  id: string;
  icon: string;
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <Paper
      onClick={onSelect}
      sx={{
        px: 1.2,
        py: 0.8,
        borderRadius: 1.5,
        bgcolor: selected ? 'rgba(99, 102, 241, 0.15)' : '#0f172a',
        border: selected ? '1.5px solid #6366f1' : '1px solid #334155',
        cursor: 'pointer',
        textAlign: 'center',
        transition: 'all 0.15s ease',
        minWidth: 48,
        '&:hover': { borderColor: '#6366f1' },
      }}
    >
      <Typography sx={{ fontSize: '1.1rem', lineHeight: 1.2 }}>{icon}</Typography>
      <Typography
        variant="caption"
        sx={{
          color: selected ? '#a5b4fc' : '#94a3b8',
          fontSize: '0.55rem',
          fontWeight: selected ? 700 : 400,
          display: 'block',
        }}
      >
        {label}
      </Typography>
      {selected && (
        <Box
          sx={{
            width: 5,
            height: 5,
            borderRadius: '50%',
            bgcolor: '#6366f1',
            mx: 'auto',
            mt: 0.3,
          }}
        />
      )}
    </Paper>
  );
}

/* ─── Report Card ─── */

function ReportCard({ report }: { report: NearbyReport }) {
  const [upvoted, setUpvoted] = useState(false);
  const [downvoted, setDownvoted] = useState(false);

  const severityEmoji = SEVERITY_LEVELS[report.severity - 1]?.emoji || '😐';

  return (
    <Box sx={{ py: 0.5 }}>
      {/* User info line */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 0.5 }}>
        <Avatar sx={{ width: 18, height: 18, bgcolor: '#334155', fontSize: '0.5rem' }}>
          👤
        </Avatar>
        <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.7rem' }}>
          {report.user}
        </Typography>
        <Typography variant="caption" sx={{ color: '#475569', fontSize: '0.6rem' }}>
          •
        </Typography>
        <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.65rem' }}>
          {report.timeAgo}
        </Typography>
        <Typography variant="caption" sx={{ color: '#475569', fontSize: '0.6rem' }}>
          •
        </Typography>
        <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.65rem' }}>
          {report.distance}
        </Typography>
      </Box>

      {/* Source + severity line */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 0.5 }}>
        <Typography sx={{ fontSize: '0.85rem' }}>{report.sourceIcon}</Typography>
        <Typography variant="caption" sx={{ color: '#e2e8f0', fontSize: '0.75rem', fontWeight: 500 }}>
          {report.sourceLabel}
        </Typography>
        <Chip
          label={`${report.noiseLevel}dB`}
          size="small"
          sx={{
            height: 18,
            fontSize: '0.6rem',
            fontWeight: 700,
            bgcolor:
              report.noiseLevel >= 85
                ? 'rgba(239,68,68,0.15)'
                : report.noiseLevel >= 70
                ? 'rgba(249,115,22,0.15)'
                : 'rgba(250,204,21,0.15)',
            color:
              report.noiseLevel >= 85
                ? '#f87171'
                : report.noiseLevel >= 70
                ? '#fb923c'
                : '#facc15',
            border: 'none',
          }}
        />
        <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.65rem' }}>
          Severity: {severityEmoji}
        </Typography>
      </Box>

      {/* Note */}
      <Typography
        variant="caption"
        sx={{ color: '#cbd5e1', fontSize: '0.75rem', fontStyle: 'italic', display: 'block', mb: 0.8 }}
      >
        "{report.note}"
      </Typography>

      {/* Actions */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 0.3, cursor: 'pointer' }}
          onClick={() => setUpvoted(!upvoted)}
        >
          <ThumbUpIcon
            sx={{
              fontSize: 13,
              color: upvoted ? '#4ade80' : '#64748b',
            }}
          />
          <Typography variant="caption" sx={{ color: upvoted ? '#4ade80' : '#64748b', fontSize: '0.7rem' }}>
            {report.upvotes + (upvoted ? 1 : 0)}
          </Typography>
        </Box>
        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 0.3, cursor: 'pointer' }}
          onClick={() => setDownvoted(!downvoted)}
        >
          <ThumbDownIcon
            sx={{
              fontSize: 13,
              color: downvoted ? '#f87171' : '#64748b',
            }}
          />
          <Typography variant="caption" sx={{ color: downvoted ? '#f87171' : '#64748b', fontSize: '0.7rem' }}>
            {report.downvotes + (downvoted ? 1 : 0)}
          </Typography>
        </Box>
        <Typography variant="caption" sx={{ color: '#475569', fontSize: '0.6rem' }}>│</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3, cursor: 'pointer' }}>
          <FlagIcon sx={{ fontSize: 12, color: '#64748b' }} />
          <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.65rem' }}>
            Report
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

/* ─── Leaderboard Row ─── */

function LeaderboardRow({
  rank,
  medal,
  username,
  reports,
}: LeaderboardEntry) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Typography sx={{ fontSize: '1rem', width: 24, textAlign: 'center' }}>
        {medal}
      </Typography>
      <Typography
        variant="caption"
        sx={{ color: '#e2e8f0', fontWeight: 600, fontSize: '0.75rem', flexGrow: 1 }}
      >
        {username}
      </Typography>
      <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.7rem' }}>
        {reports} reports
      </Typography>
    </Box>
  );
}
