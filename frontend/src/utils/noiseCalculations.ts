/**
 * Noise calculation utilities based on WHO/NIOSH standards.
 */

/**
 * Calculate equivalent continuous noise level (Leq).
 * L_eq = 10 * log10( (1/N) * Σ 10^(Li/10) )
 */
export function calculateLeq(samples: number[]): number {
  if (samples.length === 0) return 0;

  let sumPower = 0;
  for (const sample of samples) {
    sumPower += Math.pow(10, sample / 10);
  }
  return 10 * Math.log10(sumPower / samples.length);
}

/**
 * Calculate noise dose (NIOSH criteria).
 * Based on 85 dB TWA for 8 hours with 3 dB exchange rate.
 * Dose% = (C / T) * 100
 * where T = 8 / 2^((L-85)/3) hours allowed at level L
 */
export function calculateNoiseDose(leq: number, durationHours: number): number {
  const allowedHours = 8 / Math.pow(2, (leq - 85) / 3);
  return Math.max(0, (durationHours / allowedHours) * 100);
}

/**
 * Get WHO health risk category for a given noise level.
 */
export function getNoiseCategory(db: number): {
  label: string;
  color: string;
  risk: 'low' | 'moderate' | 'high' | 'dangerous';
} {
  if (db < 40) return { label: 'Quiet', color: '#4ade80', risk: 'low' };
  if (db < 60) return { label: 'Moderate', color: '#facc15', risk: 'moderate' };
  if (db < 80) return { label: 'Loud', color: '#f97316', risk: 'high' };
  return { label: 'Dangerous', color: '#ef4444', risk: 'dangerous' };
}

/**
 * Calculate time until hearing damage at a given noise level.
 * Based on NIOSH REL: 85 dB for 8 hours, halving every 3 dB increase.
 */
export function timeToHearingDamage(db: number): {
  hours: number;
  minutes: number;
  description: string;
} {
  if (db < 85) {
    return { hours: Infinity, minutes: Infinity, description: 'Safe level' };
  }

  const hours = 8 / Math.pow(2, (db - 85) / 3);
  const totalMinutes = Math.round(hours * 60);

  if (hours >= 1) {
    return {
      hours: Math.floor(hours),
      minutes: totalMinutes % 60,
      description: `${Math.floor(hours)}h ${totalMinutes % 60}m`,
    };
  }

  return {
    hours: 0,
    minutes: totalMinutes,
    description: `${totalMinutes} minutes`,
  };
}

/**
 * Convert linear amplitude to decibels.
 */
export function amplitudeToDb(amplitude: number): number {
  if (amplitude <= 0) return -Infinity;
  return 20 * Math.log10(amplitude);
}

/**
 * Convert decibels to linear amplitude.
 */
export function dbToAmplitude(db: number): number {
  return Math.pow(10, db / 20);
}

/**
 * A-weighting filter approximation for perceptual noise level.
 * Adjusts raw dB SPL to match human hearing perception.
 */
export function applyAWeighting(db: number, frequency: number): number {
  // Simplified A-weighting curve
  const f2 = frequency * frequency;
  const numerator = 12194 * 12194 * f2 * f2;
  const denominator =
    (f2 + 20.6 * 20.6) *
    Math.sqrt((f2 + 107.7 * 107.7) * (f2 + 737.9 * 737.9)) *
    (f2 + 12194 * 12194);

  const rA = numerator / denominator;
  const aWeightDb = 20 * Math.log10(rA) + 2.0;

  return db + aWeightDb;
}

/**
 * Calculate the combined noise level from multiple sources.
 * L_total = 10 * log10( Σ 10^(Li/10) )
 */
export function combinedNoiseLevel(sources: number[]): number {
  if (sources.length === 0) return 0;

  let sumPower = 0;
  for (const source of sources) {
    sumPower += Math.pow(10, source / 10);
  }
  return 10 * Math.log10(sumPower);
}
