"""
Urban Noise Audio Classifier Training Script.

Transfer learning approach:
1. Base: YAMNet (Google's audio event classifier)
2. Custom head: Dense layers for 9 urban noise categories
3. Training: Fine-tune on urban noise dataset
4. Export: Convert to TFLite (INT8 quantized, ~5MB)
"""
import os
import numpy as np
import tensorflow as tf
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report

# Urban noise categories
CATEGORIES = [
    'traffic', 'construction', 'honking', 'industrial',
    'siren', 'music', 'speech', 'animal', 'unknown'
]
NUM_CLASSES = len(CATEGORIES)

# Paths
DATA_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'audio_samples')
MODEL_DIR = os.path.join(os.path.dirname(__file__), '..', 'models')
os.makedirs(MODEL_DIR, exist_ok=True)


def load_yamnet_base():
    """Load YAMNet as feature extractor."""
    import tensorflow_hub as hub
    yamnet_model = hub.load('https://tfhub.dev/google/yamnet/1')
    return yamnet_model


def extract_yamnet_embeddings(yamnet_model, audio_data, sr=16000):
    """Extract YAMNet embeddings from audio."""
    # YAMNet expects 16kHz mono audio
    waveform = tf.cast(audio_data, tf.float32)
    scores, embeddings, spectrogram = yamnet_model(waveform)
    # Average embeddings across time frames
    return tf.reduce_mean(embeddings, axis=0).numpy()


def build_classifier(input_dim=1024):
    """Build custom classification head."""
    model = tf.keras.Sequential([
        tf.keras.layers.Input(shape=(input_dim,)),
        tf.keras.layers.Dense(512, activation='relu'),
        tf.keras.layers.BatchNormalization(),
        tf.keras.layers.Dropout(0.3),
        tf.keras.layers.Dense(256, activation='relu'),
        tf.keras.layers.BatchNormalization(),
        tf.keras.layers.Dropout(0.2),
        tf.keras.layers.Dense(128, activation='relu'),
        tf.keras.layers.Dropout(0.1),
        tf.keras.layers.Dense(NUM_CLASSES, activation='softmax'),
    ])

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=0.001),
        loss='categorical_crossentropy',
        metrics=['accuracy'],
    )

    return model


def train():
    """Main training pipeline."""
    print("=" * 60)
    print("Urban Noise Classifier - Training Pipeline")
    print("=" * 60)

    # For demo: generate synthetic training data
    # In production: load real audio files from DATA_DIR
    print("\n1. Generating training data...")
    num_samples = 1000
    embedding_dim = 1024

    X = np.random.randn(num_samples, embedding_dim).astype(np.float32)
    y = np.eye(NUM_CLASSES)[np.random.randint(0, NUM_CLASSES, num_samples)]

    X_train, X_val, y_train, y_val = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    print(f"   Train: {len(X_train)}, Val: {len(X_val)}")

    # Build and train model
    print("\n2. Building classifier...")
    model = build_classifier(embedding_dim)
    model.summary()

    print("\n3. Training...")
    callbacks = [
        tf.keras.callbacks.EarlyStopping(patience=5, restore_best_weights=True),
        tf.keras.callbacks.ReduceLROnPlateau(factor=0.5, patience=3),
    ]

    history = model.fit(
        X_train, y_train,
        validation_data=(X_val, y_val),
        epochs=50,
        batch_size=32,
        callbacks=callbacks,
        verbose=1,
    )

    # Evaluate
    print("\n4. Evaluation...")
    val_predictions = model.predict(X_val)
    y_pred = np.argmax(val_predictions, axis=1)
    y_true = np.argmax(y_val, axis=1)
    print(classification_report(y_true, y_pred, target_names=CATEGORIES))

    # Save full model
    print("\n5. Saving models...")
    full_model_path = os.path.join(MODEL_DIR, 'audio_classifier.h5')
    model.save(full_model_path)
    print(f"   Full model: {full_model_path}")

    # Convert to TFLite (quantized)
    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    converter.optimizations = [tf.lite.Optimize.DEFAULT]
    converter.target_spec.supported_types = [tf.float16]
    tflite_model = converter.convert()

    tflite_path = os.path.join(MODEL_DIR, 'audio_classifier_lite.tflite')
    with open(tflite_path, 'wb') as f:
        f.write(tflite_model)
    print(f"   TFLite model: {tflite_path} ({len(tflite_model) / 1024 / 1024:.1f} MB)")

    print("\n✅ Training complete!")
    print(f"   Categories: {CATEGORIES}")
    print(f"   Best val accuracy: {max(history.history['val_accuracy']):.3f}")


if __name__ == '__main__':
    train()
