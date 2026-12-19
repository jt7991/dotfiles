---
name: elevenlabs-voiceover
description: Generate voiceovers and spoken narration using ElevenLabs, the user's preferred voice, and an API key retrieved from Bitwarden Secrets Manager. Use for requests to add or replace narration in videos, explainers, presentations, or standalone audio.
---

# ElevenLabs voiceover

Use ElevenLabs for requested voiceovers, with voice ID `0hh7H4ZVAtaGpm1VZyEN` ([selected voice](https://elevenlabs.io/voices/0hh7H4ZVAtaGpm1VZyEN)), unless the user explicitly chooses another voice or provider. This preference applies across projects.

Retrieve the API key from **Bitwarden Secrets Manager** each time. Do not ask the user to paste it into chat or copy it into a project `.env` file. Do not substitute the Bitwarden Password Manager CLI (`bw`) for Secrets Manager (`bws`).

## Generate narration

1. Prepare the narration text from the user's requested content. For an existing video, preserve its meaning and update timing to match the new audio.
   Always give an approximate generation cost before making the paid request, and include the estimate with the delivered audio. Count the actual submitted characters across all segments; use the selected model's current official pricing and any known voice multiplier. Prefer the account's actual plan/rate when accessible. Otherwise state the pricing assumption and give an approximate USD amount or range plus estimated credits. Distinguish credit consumption from extra cash charges when included credits cover the request. Never claim an exact charge without billing evidence. Check https://elevenlabs.io/pricing/api and current billing documentation instead of treating a saved price as permanent. If generation fails, state that no audio was produced and report charge uncertainty accurately.
2. Use `scripts/voiceover.py` with a UTF-8 text file and an MP3 output path. It captures Bitwarden output in memory, selects the secret named `Elevenlabs`, and sends it only to the ElevenLabs API. The default model is `eleven_multilingual_v2`.

   ```sh
   python3 /path/to/elevenlabs-voiceover/scripts/voiceover.py --text-file narration.txt --output narration.mp3
   ```

   Resolve the script relative to this skill. Use `--check` alone to verify secret retrieval without generating audio or spending ElevenLabs credits. `--secret-id` (or `ELEVENLABS_BWS_SECRET_ID`) selects a known secret directly; `--secret-name` selects a different exact name. These selectors are identifiers, never secret values. Do not guess if multiple secrets match.
3. Authenticate `bws` through the user's existing local setup. On this machine, load `~/.zshrc` in the same shell invocation before running the helper when the token is not already available (`source ~/.zshrc >/dev/null 2>&1`). A previous tool call's shell environment does not persist. The CLI supports `BWS_ACCESS_TOKEN`; have the user configure access locally if unavailable. A failed lookup is an access/setup issue, not a reason to use a different key source. Ask only for the missing secret name/ID or local authentication setup, never the credential itself. Do not dump raw `bws` results, stderr, environment variables, or credentials into tool output.
4. Generate the requested audio once and reuse it when rerendering visuals. No automatic retries after ambiguous timeouts, which could duplicate billable work. On authentication, quota, or voice-access failures, report the issue without silently switching voices. Read current official API documentation if adjustments are needed.
5. For videos, use actual audio durations or alignment to retime diagrams and captions, mix speech clearly above background sound, and verify the final media decodes and remains synchronized. Deliver a clickable artifact link. For audio-only requests, deliver the audio.

The skill does not require publishing or modifying account settings. Keep keys and access tokens out of files, command arguments, logs, generated artifacts, and source control.

References: [Bitwarden Secrets Manager CLI](https://bitwarden.com/help/secrets-manager-cli/), [ElevenLabs speech API](https://elevenlabs.io/docs/api-reference/text-to-speech/convert).
