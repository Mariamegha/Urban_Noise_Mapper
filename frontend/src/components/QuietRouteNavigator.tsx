import React, { useState, useMemo } from 'react';
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  IconButton,
  Stack,
  Chip,
  Divider,
  InputAdornment,
  CircularProgress,
  Card,
  CardContent,
  CardActionArea,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SearchIcon from '@mui/icons-material/Search';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import VolumeDownIcon from '@mui/icons-material/VolumeDown';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import StraightenIcon from '@mui/icons-material/Straighten';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import NavigationIcon from '@mui/icons-material/Navigation';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapContainer,
  TileLayer,
  Polyline,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface QuietRouteNavigatorProps {
  onBack: () => void;
}

interface RouteOption {
  id: string;
  label: string;
  type: 'quietest' | 'balanced' | 'fastest';
  avgNoise: number;
  peakNoise: number;
  duration: number; // minutes
  distance: number; // km
  via: string;
  noiseProfile: number[];
  color: string;
  coordinates: [number, number][];
  selected: boolean;
}

// Custom marker icons
const startIcon = L.divIcon({
  html: '<div style="width:20px;height:20px;border-radius:50%;background:#6366f1;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:10px;color:#fff;font-weight:bold;">A</div>',
  className: '',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const endIcon = L.divIcon({
  html: '<div style="width:20px;height:20px;border-radius:50%;background:#ef4444;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:10px;color:#fff;font-weight:bold;">B</div>',
  className: '',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

// Demo routes (Bangalore: Koramangala → Indiranagar)
const DEMO_ROUTES: RouteOption[] = [
  {
    id: 'route-1',
    label: 'Route 1',
    type: 'quietest',
    avgNoise: 48,
    peakNoise: 62,
    duration: 18,
    distance: 3.2,
    via: 'Park Road',
    noiseProfile: [30, 35, 38, 42, 38, 35, 32, 30, 35, 42, 38, 30],
    color: '#4ade80',
    coordinates: [
      [12.9352, 77.6245],
      [12.9370, 77.6260],
      [12.9400, 77.6300],
      [12.9430, 77.6340],
      [12.9460, 77.6370],
      [12.9500, 77.6400],
      [12.9540, 77.6390],
      [12.9570, 77.6380],
      [12.9600, 77.6370],
      [12.9630, 77.6380],
      [12.9710, 77.6410],
      [12.9784, 77.6408],
    ],
    selected: true,
  },
  {
    id: 'route-2',
    label: 'Route 2',
    type: 'balanced',
    avgNoise: 65,
    peakNoise: 78,
    duration: 14,
    distance: 2.8,
    via: '80ft Road',
    noiseProfile: [35, 45, 60, 72, 60, 45, 60, 72, 60, 45, 35],
    color: '#facc15',
    coordinates: [
      [12.9352, 77.6245],
      [12.9380, 77.6270],
      [12.9420, 77.6310],
      [12.9470, 77.6340],
      [12.9520, 77.6360],
      [12.9580, 77.6380],
      [12.9640, 77.6390],
      [12.9700, 77.6400],
      [12.9784, 77.6408],
    ],
    selected: false,
  },
  {
    id: 'route-3',
    label: 'Route 3',
    type: 'fastest',
    avgNoise: 82,
    peakNoise: 95,
    duration: 11,
    distance: 2.4,
    via: 'Main Highway',
    noiseProfile: [60, 72, 85, 78, 88, 75, 85, 78, 60, 75, 85],
    color: '#ef4444',
    coordinates: [
      [12.9352, 77.6245],
      [12.9400, 77.6280],
      [12.9460, 77.6320],
      [12.9540, 77.6350],
      [12.9620, 77.6370],
      [12.9700, 77.6390],
      [12.9784, 77.6408],
    ],
    selected: false,
  },
];

export function QuietRouteNavigator({ onBack }: QuietRouteNavigatorProps) {
  const [fromText, setFromText] = useState('Koramangala 4th Block');
  const [toText, setToText] = useState('Indiranagar Metro Station');
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);

  const handleFindRoute = async () => {
    setIsSearching(true);
    // Simulate API call for route calculation
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setRoutes(DEMO_ROUTES);
    setSelectedRoute('route-1');
    setIsSearching(false);
    setShowResults(true);
  };

  const handleSwapLocations = () => {
    const temp = fromText;
    setFromText(toText);
    setToText(temp);
  };

  const handleSelectRoute = (id: string) => {
    setSelectedRoute(id);
    setRoutes((prev) =>
      prev.map((r) => ({ ...r, selected: r.id === id }))
    );
  };

  const activeRoute = routes.find((r) => r.id === selectedRoute);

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
          QUIET ROUTE FINDER
        </Typography>
        <VolumeOffIcon sx={{ color: '#94a3b8' }} />
      </Box>

      {/* Scrollable content */}
      <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
        {/* Search Section */}
        <Paper
          sx={{
            mx: 2,
            mt: 2,
            p: 2,
            borderRadius: 2,
            bgcolor: '#1e293b',
            border: '1px solid #334155',
          }}
        >
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Box sx={{ flexGrow: 1 }}>
              <TextField
                fullWidth
                size="small"
                value={fromText}
                onChange={(e) => setFromText(e.target.value)}
                placeholder="From location..."
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LocationOnIcon sx={{ color: '#6366f1', fontSize: 18 }} />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  mb: 1,
                  '& .MuiOutlinedInput-root': {
                    bgcolor: '#0f172a',
                    borderRadius: 1.5,
                    '& fieldset': { borderColor: '#334155' },
                    '&:hover fieldset': { borderColor: '#6366f1' },
                    '&.Mui-focused fieldset': { borderColor: '#6366f1' },
                  },
                  '& .MuiInputBase-input': { color: '#e2e8f0', fontSize: '0.85rem' },
                }}
              />
              <TextField
                fullWidth
                size="small"
                value={toText}
                onChange={(e) => setToText(e.target.value)}
                placeholder="To location..."
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LocationOnIcon sx={{ color: '#ef4444', fontSize: 18 }} />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    bgcolor: '#0f172a',
                    borderRadius: 1.5,
                    '& fieldset': { borderColor: '#334155' },
                    '&:hover fieldset': { borderColor: '#6366f1' },
                    '&.Mui-focused fieldset': { borderColor: '#6366f1' },
                  },
                  '& .MuiInputBase-input': { color: '#e2e8f0', fontSize: '0.85rem' },
                }}
              />
            </Box>

            <IconButton
              onClick={handleSwapLocations}
              sx={{ color: '#94a3b8', bgcolor: '#0f172a', borderRadius: 1.5, p: 1 }}
              aria-label="Swap locations"
            >
              <SwapVertIcon fontSize="small" />
            </IconButton>
          </Box>

          <Button
            variant="contained"
            fullWidth
            startIcon={isSearching ? <CircularProgress size={16} color="inherit" /> : <SearchIcon />}
            onClick={handleFindRoute}
            disabled={isSearching || !fromText || !toText}
            sx={{
              mt: 1.5,
              py: 1.2,
              borderRadius: 2,
              fontWeight: 700,
              fontSize: '0.85rem',
              bgcolor: '#6366f1',
              '&:hover': { bgcolor: '#4f46e5' },
            }}
          >
            {isSearching ? 'CALCULATING...' : 'FIND ROUTE'}
          </Button>
        </Paper>

        {/* Route Map */}
        {showResults && (
          <Paper
            sx={{
              mx: 2,
              mt: 2,
              borderRadius: 2,
              overflow: 'hidden',
              border: '1px solid #334155',
              height: 200,
            }}
          >
            <RouteMap routes={routes} selectedRoute={selectedRoute} />
          </Paper>
        )}

        {/* Route Comparison */}
        <AnimatePresence>
          {showResults && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
            >
              <Paper
                sx={{
                  mx: 2,
                  mt: 2,
                  mb: 2,
                  p: 2,
                  borderRadius: 2,
                  bgcolor: '#1e293b',
                  border: '1px solid #334155',
                }}
              >
                <Typography
                  variant="caption"
                  sx={{ color: '#94a3b8', fontWeight: 600, mb: 1.5, display: 'block' }}
                >
                  ROUTE COMPARISON
                </Typography>

                <Stack spacing={1.5}>
                  {routes.map((route) => (
                    <RouteCard
                      key={route.id}
                      route={route}
                      isSelected={route.id === selectedRoute}
                      onSelect={() => handleSelectRoute(route.id)}
                    />
                  ))}
                </Stack>
              </Paper>

              {/* Start Navigation Button */}
              <Box sx={{ px: 2, pb: 2 }}>
                <Button
                  variant="contained"
                  fullWidth
                  size="large"
                  startIcon={<NavigationIcon />}
                  disabled={!selectedRoute}
                  sx={{
                    py: 1.5,
                    borderRadius: 2,
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    background: 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',
                    color: '#052e16',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                    },
                  }}
                >
                  START NAVIGATION (Quiet Route)
                </Button>
              </Box>
            </motion.div>
          )}
        </AnimatePresence>
      </Box>
    </Box>
  );
}

/* ─── Route Map ─── */

function RouteMap({
  routes,
  selectedRoute,
}: {
  routes: RouteOption[];
  selectedRoute: string | null;
}) {
  const center: [number, number] = [12.9568, 77.6327];

  return (
    <MapContainer
      center={center}
      zoom={14}
      style={{ height: '100%', width: '100%' }}
      zoomControl={false}
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; OpenStreetMap'
      />

      {/* Draw routes (non-selected first, selected on top) */}
      {routes
        .sort((a, b) => (a.id === selectedRoute ? 1 : -1))
        .map((route) => (
          <Polyline
            key={route.id}
            positions={route.coordinates}
            pathOptions={{
              color: route.color,
              weight: route.id === selectedRoute ? 5 : 3,
              opacity: route.id === selectedRoute ? 1 : 0.4,
              dashArray: route.id === selectedRoute ? undefined : '8, 8',
            }}
          />
        ))}

      {/* Start marker */}
      <Marker position={[12.9352, 77.6245]} icon={startIcon}>
        <Popup>
          <Typography variant="body2" fontWeight={600}>
            A: Koramangala 4th Block
          </Typography>
        </Popup>
      </Marker>

      {/* End marker */}
      <Marker position={[12.9784, 77.6408]} icon={endIcon}>
        <Popup>
          <Typography variant="body2" fontWeight={600}>
            B: Indiranagar Metro Station
          </Typography>
        </Popup>
      </Marker>
    </MapContainer>
  );
}

/* ─── Route Card ─── */

function RouteCard({
  route,
  isSelected,
  onSelect,
}: {
  route: RouteOption;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const noiseIcon =
    route.type === 'quietest' ? (
      <VolumeOffIcon sx={{ fontSize: 16, color: '#4ade80' }} />
    ) : route.type === 'balanced' ? (
      <VolumeDownIcon sx={{ fontSize: 16, color: '#facc15' }} />
    ) : (
      <VolumeUpIcon sx={{ fontSize: 16, color: '#ef4444' }} />
    );

  const typeLabel =
    route.type === 'quietest'
      ? 'Quietest'
      : route.type === 'balanced'
      ? 'Balanced'
      : 'Fastest';

  return (
    <Card
      sx={{
        bgcolor: isSelected ? 'rgba(99, 102, 241, 0.08)' : '#0f172a',
        border: isSelected ? '1.5px solid #6366f1' : '1px solid #334155',
        borderRadius: 2,
        transition: 'all 0.2s ease',
        cursor: 'pointer',
        '&:hover': {
          borderColor: '#6366f1',
          bgcolor: 'rgba(99, 102, 241, 0.05)',
        },
      }}
    >
      <CardActionArea onClick={onSelect} sx={{ p: 0 }}>
        <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
          {/* Route header */}
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
            {isSelected && (
              <CheckCircleIcon sx={{ fontSize: 16, color: '#4ade80', mr: 0.5 }} />
            )}
            <Typography
              variant="body2"
              sx={{
                color: isSelected ? '#e2e8f0' : '#94a3b8',
                fontWeight: 700,
                fontSize: '0.8rem',
                flexGrow: 1,
              }}
            >
              {route.label} ({typeLabel})
            </Typography>
            <Chip
              label={route.type === 'quietest' ? '🟢' : route.type === 'balanced' ? '🟡' : '🔴'}
              size="small"
              sx={{ height: 20, fontSize: '0.7rem', bgcolor: 'transparent' }}
            />
          </Box>

          {/* Stats row */}
          <Box sx={{ display: 'flex', gap: 1.5, mb: 1, flexWrap: 'wrap' }}>
            <StatChip icon={noiseIcon} label={`Avg: ${route.avgNoise}dB`} />
            <StatChip
              icon={<AccessTimeIcon sx={{ fontSize: 14, color: '#94a3b8' }} />}
              label={`${route.duration} min`}
            />
            <StatChip
              icon={<StraightenIcon sx={{ fontSize: 14, color: '#94a3b8' }} />}
              label={`${route.distance} km`}
            />
          </Box>

          {/* Peak + Via */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.65rem' }}>
              Peak: {route.peakNoise}dB
              {route.peakNoise >= 85 && (
                <WarningAmberIcon sx={{ fontSize: 12, color: '#f59e0b', ml: 0.5, verticalAlign: 'middle' }} />
              )}
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.65rem' }}>
              │ Via: {route.via}
            </Typography>
          </Box>

          {/* Noise Profile Mini Chart */}
          <Box sx={{ display: 'flex', alignItems: 'end', gap: '2px', height: 20 }}>
            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.55rem', mr: 0.5 }}>
              Noise:
            </Typography>
            {route.noiseProfile.map((val, i) => (
              <Box
                key={i}
                sx={{
                  width: 6,
                  height: `${(val / 100) * 18}px`,
                  minHeight: 2,
                  borderRadius: 0.5,
                  bgcolor: route.color,
                  opacity: 0.7 + (val / 100) * 0.3,
                }}
              />
            ))}
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

/* ─── Stat Chip ─── */

function StatChip({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
      {icon}
      <Typography variant="caption" sx={{ color: '#cbd5e1', fontSize: '0.7rem', fontWeight: 500 }}>
        {label}
      </Typography>
    </Box>
  );
}
