#!/usr/bin/env python3
"""Qwen3-ASR CLI - Speech to text transcription using Qwen3-ASR model."""

import sys
import os
import warnings
import logging
import argparse
from pathlib import Path

# Suppress warnings from third-party libraries
os.environ["TRANSFORMERS_VERBOSITY"] = "error"
warnings.filterwarnings("ignore")
logging.getLogger("transformers").setLevel(logging.ERROR)
logging.getLogger("transformers.generation").setLevel(logging.ERROR)

import torch
from qwen_asr import Qwen3ASRModel


def main():
    parser = argparse.ArgumentParser(
        description="Speech to text transcription using Qwen3-ASR model",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  qwen3-asr-cli recording.mp3
  qwen3-asr-cli recording.mp3 --model Qwen/Qwen3-ASR-0.6B
  qwen3-asr-cli recording.mp3 --model ./Qwen3-ASR-1.7B
        """
    )
    parser.add_argument("audio_file", help="Path to the audio file to transcribe")
    parser.add_argument(
        "--model",
        default="Qwen/Qwen3-ASR-1.7B",
        help="Model name or path (default: Qwen/Qwen3-ASR-1.7B). Use official model name (e.g., Qwen/Qwen3-ASR-0.6B) or local path (e.g., ./Qwen3-ASR-1.7B)"
    )
    
    args = parser.parse_args()
    audio_path = args.audio_file
    model_name_or_path = args.model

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
        model_name_or_path,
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
