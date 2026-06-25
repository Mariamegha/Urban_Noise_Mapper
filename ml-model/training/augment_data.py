"""
Audio data augmentation for training robustness.

Techniques:
- Time stretching
- Pitch shifting
- Adding background noise
- Random gain
- Time shifting
- Frequency masking (SpecAugment)
"""
import numpy as np
import librosa


def time_stretch(audio, rate_range=(0.8, 1.2)):
    """Stretch or compress audio in time."""
    rate = np.random.uniform(*rate_range)
    return librosa.effects.time_stretch(audio, rate=rate)


def pitch_shift(audio, sr=22050, n_steps_range=(-3, 3)):
    """Shift pitch up or down."""
    n_steps = np.random.uniform(*n_steps_range)
    return librosa.effects.pitch_shift(audio, sr=sr, n_steps=n_steps)


def add_noise(audio, noise_factor_range=(0.002, 0.01)):
    """Add Gaussian noise."""
    noise_factor = np.random.uniform(*noise_factor_range)
    noise = np.random.randn(len(audio))
    return audio + noise_factor * noise


def random_gain(audio, gain_range=(-6, 6)):
    """Apply random gain in dB."""
    gain_db = np.random.uniform(*gain_range)
    gain_linear = 10 ** (gain_db / 20)
    return audio * gain_linear


def time_shift(audio, shift_range=(-0.3, 0.3)):
    """Shift audio in time (fraction of total length)."""
    shift_fraction = np.random.uniform(*shift_range)
    shift_samples = int(len(audio) * shift_fraction)
    if shift_samples > 0:
        return np.concatenate([np.zeros(shift_samples), audio[:-shift_samples]])
    elif shift_samples < 0:
        return np.concatenate([audio[-shift_samples:], np.zeros(-shift_samples)])
    return audio


def frequency_mask(spectrogram, num_masks=2, max_width=10):
    """SpecAugment: mask random frequency bands."""
    masked = spectrogram.copy()
    num_freq_bins = spectrogram.shape[0]

    for _ in range(num_masks):
        f = np.random.randint(0, max_width)
        f0 = np.random.randint(0, num_freq_bins - f)
        masked[f0:f0 + f, :] = 0

    return masked


def time_mask(spectrogram, num_masks=2, max_width=20):
    """SpecAugment: mask random time steps."""
    masked = spectrogram.copy()
    num_time_steps = spectrogram.shape[1]

    for _ in range(num_masks):
        t = np.random.randint(0, max_width)
        t0 = np.random.randint(0, num_time_steps - t)
        masked[:, t0:t0 + t] = 0

    return masked


def augment_audio(audio, sr=22050, num_augments=3):
    """Apply random augmentation pipeline."""
    augmented_samples = []

    augmentations = [
        lambda a: time_stretch(a),
        lambda a: pitch_shift(a, sr),
        lambda a: add_noise(a),
        lambda a: random_gain(a),
        lambda a: time_shift(a),
    ]

    for _ in range(num_augments):
        aug_audio = audio.copy()
        # Apply 1-3 random augmentations
        num_ops = np.random.randint(1, 4)
        ops = np.random.choice(augmentations, num_ops, replace=False)
        for op in ops:
            try:
                aug_audio = op(aug_audio)
            except Exception:
                pass
        augmented_samples.append(aug_audio)

    return augmented_samples


if __name__ == '__main__':
    # Demo
    print("Audio augmentation utilities loaded.")
    print("Available augmentations:")
    print("  - time_stretch")
    print("  - pitch_shift")
    print("  - add_noise")
    print("  - random_gain")
    print("  - time_shift")
    print("  - frequency_mask (spectrogram)")
    print("  - time_mask (spectrogram)")
