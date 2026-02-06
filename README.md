# Qwen3-ASR-CLI

A command-line tool for speech-to-text transcription using [Qwen3-ASR](https://huggingface.co/Qwen/Qwen3-ASR-0.6B) model.

## Features

- 🎤 High-quality speech recognition powered by Qwen3-ASR
- 🚀 Supports CUDA, MPS (Apple Silicon), and CPU
- 📝 Clean text output, perfect for piping and scripting
- 🔌 Works as a CLI provider in [OpenClaw](https://docs.openclaw.ai/)

## Installation

### Prerequisites

- Python 3.12+
- [uv](https://github.com/astral-sh/uv) package manager

### Steps

1. Clone the repository:

```bash
git clone https://github.com/cnjack/qwen3-asr-cli.git
cd qwen3-asr-cli
```

2. Download the Qwen3-ASR model:

```bash
# Using huggingface-cli
huggingface-cli download Qwen/Qwen3-ASR-0.6B --local-dir Qwen3-ASR-0.6B

# Or using git lfs
git lfs install
git clone https://huggingface.co/Qwen/Qwen3-ASR-0.6B
```

3. Install globally:

```bash
uv tool install -e .
```

## Usage

```bash
qwen3-asr-cli <audio_file>
```

### Examples

```bash
# Transcribe a local audio file
qwen3-asr-cli recording.mp3

# Transcribe and save to file
qwen3-asr-cli meeting.wav > transcript.txt

# Use with other commands
qwen3-asr-cli audio.mp3 | wc -w  # Count words
```

## OpenClaw Integration

You can use `qwen3-asr-cli` as a CLI audio transcription provider in [OpenClaw](https://docs.openclaw.ai/nodes/audio).

Add the following to your OpenClaw configuration:

```json
{
  "tools": {
    "media": {
      "audio": {
        "enabled": true,
        "models": [
          {
            "type": "cli",
            "command": "qwen3-asr-cli",
            "args": ["{{MediaPath}}"],
            "timeoutSeconds": 120
          }
        ]
      }
    }
  }
}
```

This allows OpenClaw to automatically transcribe voice messages and audio attachments using Qwen3-ASR locally, without relying on external API providers.

## Supported Audio Formats

All formats supported by `librosa`:
- MP3, WAV, FLAC, OGG, M4A, and more

## License

MIT
