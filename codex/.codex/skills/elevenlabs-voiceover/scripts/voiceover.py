#!/usr/bin/env python3
"""Generate narration without persisting or displaying credentials."""

import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import urllib.error
import urllib.request


class VoiceoverError(Exception):
    pass


def retrieve_key(secret_id=None, secret_name="Elevenlabs"):
    command = ["bws", "secret", "get", secret_id] if secret_id else ["bws", "secret", "list"]
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=30)
    except (OSError, subprocess.TimeoutExpired):
        raise VoiceoverError("Bitwarden CLI unavailable or timed out; check local bws setup.") from None
    if result.returncode:
        raise VoiceoverError("Bitwarden lookup failed; check local authentication and secret permissions. Raw output withheld.")
    try:
        payload = json.loads(result.stdout)
        matches = [payload] if secret_id else [item for item in payload if item.get("key") == secret_name]
        if len(matches) != 1:
            raise VoiceoverError("Expected one matching secret. Supply its exact --secret-name or --secret-id.")
        value = matches[0].get("value")
        if not isinstance(value, str) or not value.strip():
            raise VoiceoverError("The selected Bitwarden secret is empty.")
        return value.strip()
    except (ValueError, AttributeError, TypeError):
        raise VoiceoverError("Unexpected Bitwarden response; raw output withheld.") from None


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, response, code, message, headers, new_url):
        return None


def generate(text, api_key, voice, model):
    if not voice.isalnum():
        raise VoiceoverError("Voice ID must be alphanumeric.")
    request = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128",
        data=json.dumps({"text": text, "model_id": model}).encode("utf-8"),
        headers={"xi-api-key": api_key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
        method="POST",
    )
    try:
        with urllib.request.build_opener(NoRedirect()).open(request, timeout=180) as response:
            if "audio/" not in response.headers.get("Content-Type", ""):
                raise VoiceoverError("ElevenLabs returned an unexpected content type.")
            audio = response.read()
            if not audio:
                raise VoiceoverError("ElevenLabs returned empty audio.")
            return audio
    except urllib.error.HTTPError as error:
        raise VoiceoverError(f"ElevenLabs returned HTTP {error.code}; check API permissions, voice access, or quota. No retry performed.") from None
    except (urllib.error.URLError, TimeoutError, OSError):
        raise VoiceoverError("ElevenLabs connection failed; generation may have been billed. No retry performed.") from None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--text-file", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--secret-id", default=os.environ.get("ELEVENLABS_BWS_SECRET_ID"))
    parser.add_argument("--secret-name", default="Elevenlabs")
    parser.add_argument("--voice", default="0hh7H4ZVAtaGpm1VZyEN")
    parser.add_argument("--model", default="eleven_multilingual_v2")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    try:
        text = ""
        if not args.check:
            if not args.text_file or not args.output:
                parser.error("--text-file and --output are required unless --check is used")
            if args.output.exists():
                raise VoiceoverError("Output already exists; choose a new path or reuse the existing audio.")
            text = args.text_file.read_text(encoding="utf-8").strip()
            if not text:
                raise VoiceoverError("Narration text is empty.")
            args.output.parent.mkdir(parents=True, exist_ok=True)
        api_key = retrieve_key(args.secret_id, args.secret_name)
        if args.check:
            print("Bitwarden secret retrieved successfully. No ElevenLabs request made.")
            return
        audio = generate(text, api_key, args.voice, args.model)
        with args.output.open("xb") as output_file:
            output_file.write(audio)
        print(f"Saved narration: {args.output}")
    except (VoiceoverError, OSError) as error:
        print(str(error) if isinstance(error, VoiceoverError) else "Local file operation failed.", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
