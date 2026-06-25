import React, { useEffect, useState } from 'react';
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Badge,
  Avatar,
  Button,
  Chip,
  BottomNavigation,
  BottomNavigationAction,
  Paper,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsIcon from '@mui/icons-material/Notifications';
import MapIcon from '@mui/icons-material/Map';
import BarChartIcon from '@mui/icons-material/BarChart';
import RouteIcon from '@mui/icons-material/Route';
import WarningIcon from '@mui/icons-material/Warning';
import SettingsIcon from '@mui/icons-material/Settings';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import MicIcon from '@mui/icons-material/Mic';
import { NoiseHeatmap } from './NoiseHeatmap';
import { TimeSlider } from './TimeSlider';
import { NoiseLegend } from './NoiseLegend';
import { NoiseAnalysisPanel } from './NoiseAnalysisPanel';
import { QuietRouteNavigator } from './QuietRouteNavigator';
import { StatsDashboard } from './StatsDashboard';
import { AlertsPanel } from './AlertsPanel';
import { CommunityPanel } from './CommunityPanel';
import { useNoiseStore } from '../store/useNoiseStore';
import { socketService } from '../services/socket';

type TabValue = 'map' | 'stats' | 'routes' | 'alerts' | 'settings';

export function Dashboard() {
  const [activeTab, setActiveTab] = useState<TabValue>('map');
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [showCommunity, setShowCommunity] = useState(false);
  const { alerts, isConnected } = useNoiseStore();
  const [timeValue, setTimeValue] = useState<number>(Date.now());

  const unacknowledgedAlerts = alerts.filter((a) => !a.acknowledged);

  useEffect(() => {
    socketService.connect();
    return () => socketService.disconnect();
  }, []);

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#0f172a',
      }}
    >
      {/* Top App Bar */}
      <AppBar
        position="static"
        elevation={0}
        sx={{
          bgcolor: '#1e293b',
          borderBottom: '1px solid #334155',
        }}
      >
        <Toolbar sx={{ minHeight: 56 }}>
          <IconButton edge="start" color="inherit" aria-label="menu" sx={{ mr: 1 }}>
            <MenuIcon />
          </IconButton>

          <Typography
            variant="h6"
            sx={{ fontWeight: 700, fontSize: '1rem', flexGrow: 1 }}
          >
            NOISE MAPPER
          </Typography>

          <Chip
            icon={<LocationOnIcon sx={{ fontSize: 14 }} />}
            label="Bangalore"
            size="small"
            sx={{
              mr: 1.5,
              bgcolor: 'rgba(99, 102, 241, 0.1)',
              color: '#a5b4fc',
              borderColor: 'rgba(99, 102, 241, 0.3)',
              fontSize: '0.75rem',
              height: 28,
            }}
            variant="outlined"
          />

          <IconButton color="inherit" aria-label="notifications" sx={{ mr: 0.5 }}>
            <Badge badgeContent={unacknowledgedAlerts.length} color="error">
              <NotificationsIcon />
            </Badge>
          </IconButton>

          <Avatar
            sx={{ width: 32, height: 32, bgcolor: '#6366f1', fontSize: '0.8rem' }}
          >
            U
          </Avatar>
        </Toolbar>
      </AppBar>

      {/* Main Content Area */}
      <Box sx={{ flexGrow: 1, position: 'relative', overflow: 'hidden' }}>
        {/* AI Analysis Panel (overlays everything when active) */}
        {showAnalysis && (
          <Box sx={{ position: 'absolute', inset: 0, zIndex: 2000, bgcolor: '#0f172a' }}>
            <NoiseAnalysisPanel onBack={() => setShowAnalysis(false)} />
          </Box>
        )}

        {/* Community Panel (overlays everything when active) */}
        {showCommunity && (
          <Box sx={{ position: 'absolute', inset: 0, zIndex: 2000, bgcolor: '#0f172a' }}>
            <CommunityPanel onBack={() => setShowCommunity(false)} />
          </Box>
        )}

        {activeTab === 'map' && (
          <>
            {/* Heatmap fills the entire content area */}
            <NoiseHeatmap timeValue={timeValue} />

            {/* Record/Analyze FAB */}
            <Box
              sx={{
                position: 'absolute',
                top: 12,
                left: 12,
                zIndex: 1000,
                display: 'flex',
                gap: 1,
              }}
            >
              <Button
                variant="contained"
                startIcon={<MicIcon />}
                onClick={() => setShowAnalysis(true)}
                sx={{
                  borderRadius: 6,
                  px: 2,
                  py: 1,
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  bgcolor: '#6366f1',
                  boxShadow: '0 4px 14px rgba(99,102,241,0.4)',
                  '&:hover': { bgcolor: '#4f46e5' },
                }}
              >
                Analyze
              </Button>
              <Button
                variant="contained"
                onClick={() => setShowCommunity(true)}
                sx={{
                  borderRadius: 6,
                  px: 2,
                  py: 1,
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  bgcolor: '#1e293b',
                  border: '1px solid #334155',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.3)',
                  '&:hover': { bgcolor: '#334155' },
                }}
              >
                👥 Report
              </Button>
            </Box>

            {/* Time Slider Overlay (bottom of map) */}
            <Box
              sx={{
                position: 'absolute',
                bottom: 80,
                left: 16,
                right: 16,
                zIndex: 1000,
              }}
            >
              <TimeSlider value={timeValue} onChange={setTimeValue} />
            </Box>

            {/* Legend Overlay */}
            <Box
              sx={{
                position: 'absolute',
                bottom: 150,
                left: 16,
                right: 16,
                zIndex: 1000,
              }}
            >
              <NoiseLegend />
            </Box>

            {/* Live indicator */}
            {isConnected && (
              <Chip
                label="📡 Live"
                size="small"
                sx={{
                  position: 'absolute',
                  top: 12,
                  right: 12,
                  zIndex: 1000,
                  bgcolor: 'rgba(74, 222, 128, 0.15)',
                  color: '#4ade80',
                  fontWeight: 600,
                  fontSize: '0.7rem',
                  border: '1px solid rgba(74, 222, 128, 0.3)',
                  animation: 'pulse 2s infinite',
                  '@keyframes pulse': {
                    '0%, 100%': { opacity: 1 },
                    '50%': { opacity: 0.7 },
                  },
                }}
              />
            )}
          </>
        )}

        {activeTab === 'stats' && (
          <StatsDashboard onBack={() => setActiveTab('map')} />
        )}

        {activeTab === 'routes' && (
          <QuietRouteNavigator onBack={() => setActiveTab('map')} />
        )}

        {activeTab === 'alerts' && (
          <AlertsPanel
            onBack={() => setActiveTab('map')}
            onFindQuietSpot={() => setActiveTab('routes')}
          />
        )}

        {activeTab === 'settings' && (
          <Box sx={{ p: 3, color: '#e2e8f0' }}>
            <Typography variant="h6">Settings</Typography>
            <Typography variant="body2" color="#94a3b8">
              Configure thresholds and notifications
            </Typography>
          </Box>
        )}
      </Box>

      {/* Bottom Navigation */}
      <Paper
        elevation={8}
        sx={{
          borderTop: '1px solid #334155',
          bgcolor: '#1e293b',
        }}
      >
        <BottomNavigation
          value={activeTab}
          onChange={(_, newValue) => setActiveTab(newValue)}
          sx={{
            bgcolor: '#1e293b',
            height: 64,
            '& .MuiBottomNavigationAction-root': {
              color: '#64748b',
              minWidth: 0,
              '&.Mui-selected': {
                color: '#6366f1',
              },
            },
          }}
        >
          <BottomNavigationAction
            label="Map"
            value="map"
            icon={<MapIcon />}
          />
          <BottomNavigationAction
            label="Stats"
            value="stats"
            icon={<BarChartIcon />}
          />
          <BottomNavigationAction
            label="Routes"
            value="routes"
            icon={<RouteIcon />}
          />
          <BottomNavigationAction
            label="Alerts"
            value="alerts"
            icon={
              <Badge badgeContent={unacknowledgedAlerts.length} color="error">
                <WarningIcon />
              </Badge>
            }
          />
          <BottomNavigationAction
            label="Settings"
            value="settings"
            icon={<SettingsIcon />}
          />
        </BottomNavigation>
      </Paper>
    </Box>
  );
}
