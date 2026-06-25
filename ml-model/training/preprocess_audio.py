"""
Audio preprocessing pipeline for training data.

Steps:
1. Load audio files (various formats)
2. Resample to 22050 Hz mono
3. Normalize amplitude
4. Segment into fixed-length windows
5. Extract mel-spectrogram features
6. Save as numpy arrays for training
"""
import os
import numpy as np
import librosa
import soundfile as sf
from pathlib import Path

# Configuration
SAMPLE_RATE = 22050
SEGMENT_DURATION = 5  # seconds
HOP_LENGTH = 512
N_MELS = 128
N_MFCC = 40
N_FFT = 2048


def load_audio(filepath, sr=SAMPLE_RATE):
    """Load and resample audio file."""
    audio, orig_sr = librosa.load(filepath, sr=sr, mono=True)
    return audio


def normalize_audio(audio):
    """Peak normalize audio to [-1, 1]."""
    peak = np.max(np.abs(audio))
    if peak > 0:
        return audio / peak
    return audio


def segment_audio(audio, sr=SAMPLE_RATE, duration=SEGMENT_DURATION):
    """Split audio into fixed-length segments."""
    segment_length = int(sr * duration)
    segments = []

    for start in range(0, len(audio) - segment_length + 1, segment_length):
        segment = audio[start:start + segment_length]
        segments.append(segment)

    # Pad last segment if needed
    remaining = audio[len(segments) * segment_length:]
    if len(remaining) > sr:  # Only if > 1 second
        padded = np.zeros(segment_length)
        padded[:len(remaining)] = remaining
        segments.append(padded)

    return segments


def extract_features(audio, sr=SAMPLE_RATE):
    """Extract mel-spectrogram and MFCC features."""
    # Mel spectrogram
    mel_spec = librosa.feature.melspectrogram(
        y=audio, sr=sr, n_fft=N_FFT,
        hop_length=HOP_LENGTH, n_mels=N_MELS
    )
    mel_spec_db = librosa.power_to_db(mel_spec, ref=np.max)

    # MFCCs
    mfccs = librosa.feature.mfcc(y=audio, sr=sr, n_mfcc=N_MFCC)

    # Additional features
    spectral_centroid = librosa.feature.spectral_centroid(y=audio, sr=sr)
    spectral_rolloff = librosa.feature.spectral_rolloff(y=audio, sr=sr)
    zero_crossing = librosa.feature.zero_crossing_rate(audio)
    chroma = librosa.feature.chroma_stft(y=audio, sr=sr)

    return {
        'mel_spectrogram': mel_spec_db,
        'mfccs': mfccs,
        'spectral_centroid': spectral_centroid,
        'spectral_rolloff': spectral_rolloff,
        'zero_crossing_rate': zero_crossing,
        'chroma': chroma,
    }


def process_dataset(input_dir, output_dir):
    """Process entire dataset directory."""
    input_path = Path(input_dir)
    output_path = Path(output_dir)
    output_path.mkdir(parents=True, exist_ok=True)

    categories = [d.name for d in input_path.iterdir() if d.is_dir()]
    print(f"Categories found: {categories}")

    all_features = []
    all_labels = []

    for cat_idx, category in enumerate(categories):
        cat_dir = input_path / category
        audio_files = list(cat_dir.glob('*.wav')) + list(cat_dir.glob('*.mp3'))

        print(f"\nProcessing {category}: {len(audio_files)} files")

        for filepath in audio_files:
            try:
                audio = load_audio(str(filepath))
                audio = normalize_audio(audio)
                segments = segment_audio(audio)

                for seg in segments:
                    features = extract_features(seg)
                    # Flatten features into vector
                    feature_vector = np.concatenate([
                        np.mean(features['mfccs'], axis=1),
                        np.std(features['mfccs'], axis=1),
                        np.mean(features['spectral_centroid']),
                        np.mean(features['spectral_rolloff']),
                        np.mean(features['zero_crossing_rate']),
                    ])
                    all_features.append(feature_vector)
                    all_labels.append(cat_idx)

            except Exception as e:
                print(f"  Error processing {filepath.name}: {e}")

    # Save as numpy arrays
    X = np.array(all_features, dtype=np.float32)
    y = np.array(all_labels, dtype=np.int32)

    np.save(output_path / 'features.npy', X)
    np.save(output_path / 'labels.npy', y)

    print(f"\nDataset saved: {X.shape[0]} samples, {X.shape[1]} features")
    print(f"Label distribution: {np.bincount(y)}")


if __name__ == '__main__':
    data_dir = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'audio_samples')
    output_dir = os.path.join(os.path.dirname(__file__), '..', 'data', 'processed')
    process_dataset(data_dir, output_dir)
