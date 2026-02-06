#!/usr/bin/env python3
"""Qwen3-ASR CLI - Speech to text transcription using Qwen3-ASR model."""

import sys
import os
import warnings
import logging
from pathlib import Path

# Suppress warnings from third-party libraries
os.environ["TRANSFORMERS_VERBOSITY"] = "error"
warnings.filterwarnings("ignore")
logging.getLogger("transformers").setLevel(logging.ERROR)
logging.getLogger("transformers.generation").setLevel(logging.ERROR)

import torch
from qwen_asr import Qwen3ASRModel


def main():
    if len(sys.argv) < 2:
        print("Usage: qwen3-asr <audio_file>", file=sys.stderr)
        print("Example: qwen3-asr recording.mp3", file=sys.stderr)
        sys.exit(1)

    audio_path = sys.argv[1]

    # Determine model path - use Qwen3-ASR-0.6B relative to script location
    script_dir = Path(__file__).parent.resolve()
    model_path = script_dir / "Qwen3-ASR-0.6B"
    if not model_path.exists():
        print(f"Error: Model not found at {model_path}", file=sys.stderr)
        print("Please ensure 'Qwen3-ASR-0.6B' directory exists in the project directory.", file=sys.stderr)
        sys.exit(1)

    # Determine device and dtype
    if torch.cuda.is_available():
        device_map = "cuda:0"
        dtype = torch.bfloat16
    elif torch.backends.mps.is_available():
        device_map = "mps"
        dtype = torch.float16  # MPS works better with float16
    else:
        device_map = "cpu"
        dtype = torch.float32

    # Load model
    model = Qwen3ASRModel.from_pretrained(
        str(model_path),
        dtype=dtype,
        device_map=device_map,
        max_inference_batch_size=32,
        max_new_tokens=256,
    )

    # Transcribe audio
    results = model.transcribe(
        audio=audio_path,
        language=None,  # Auto-detect language
    )

    # Output results
    if results:
        print(results[0].text)

    sys.exit(0)


if __name__ == "__main__":
    main()
