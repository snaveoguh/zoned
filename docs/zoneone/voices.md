# Causeway speech

The causeway cast has 104 individual greetings and 99 separately rendered alert responses. Residents share a pool of 32 short protest scripts. Each of the eight gate operators has a different warning. Vendors have a single line. Alert keys in the runtime lines.json prepend an a to the speaker key. The reference manifest below covers greetings. The keys in `manifest.json` match the route's population array: `c0` through `c86`, `c88`, `c91`, `c94`, `c97` are civilians. The others are eight spoken gate operators, keyed `g87`, `g89`, `g90`, `g92`, `g93`, `g95`, `g96` and `g98`. Vendors `v5` through `v1` follow the route from Silt Kitchen to Aureate Salon. The manifest records subtitle text, MP3 filename, decoded duration in seconds and the home zone. Each file is a mono 24 kHz MP3 at 64 kb/s.

## Performance and provenance

These are **synthetic performances**. The lines were written for this fictional setting. No actor recording, reference recording or custom identity clone was supplied. Each character uses a different deterministic weighted blend of four British English stock profiles from one of two groups, with separate timing, vocal range and EQ. There are eight underlying profiles and one neural model. Repeated timbres may be audible. The voices do not represent any real person or claim any endorsement. The operators have a narrower intercom sound. The audio loads on interaction. With Web Audio running, the mix pans from the position where the line started and falls away as you move. Each new line interrupts the previous one. The game falls back to plain audio and can show text without audio. [Listen to eight in-game clips](shots/causeway/cast.mp3).

The offline preparation used the following sources.

- [Kokoro-82M v1.0 model card](https://huggingface.co/hexgrad/Kokoro-82M/tree/f3ff3571791e39611d31c381e3a41a3af07b4987) and [voice bank notes](https://huggingface.co/hexgrad/Kokoro-82M/blob/f3ff3571791e39611d31c381e3a41a3af07b4987/VOICES.md). The upstream repository declares Apache License 2.0. The model card describes permissive and synthetic training material. This is the publisher's description, not an independent audit.
- [Kokoro ONNX release model-files-v1.0](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) supplied the int8 conversion and voice bank. The [Python wrapper](https://github.com/thewh1teagle/kokoro-onnx) is MIT licensed. Stock profiles were mixed in memory. No retraining.
- [ONNX Runtime](https://onnxruntime.ai/) on CPU, [Phonemizer](https://github.com/bootphon/phonemizer) and [eSpeak NG](https://github.com/espeak-ng/espeak-ng) for English pronunciation. [FFmpeg](https://ffmpeg.org/) and libmp3lame for filtering, loudness and MP3 encoding. No speech service, paid API or inference in the game.

Only rendered audio and text data are intended for the game. No weights, embeddings, executable, Python dependencies or speech engine should ship in the browser bundle. Model and tool licences govern their respective software and data. They do not certify exclusive ownership or clear every possible claim concerning generated audio. The model is Apache-2.0, not CC0. Recheck rights for any later distribution of the model or tools themselves.

## Offline preparation

The local generation workspace uses Python 3.12, the pinned packages in `requirements.txt`, FFmpeg with libmp3lame, and the two files from the ONNX release. `SHA256SUMS` records the hashes of the downloaded files. The release metadata had no upstream digest to compare. `LICENSE-model.txt`, `LICENSE-runtime` and `LICENSE-offline-GPL-3.txt` contain reference licence texts for the upstream model, Python wrapper and pronunciation tools. These are preparation references, not licences granted over the original dialogue.


## Vendor additions

[Work on the crossing](errands.md) adds ten lines with the existing vendor profiles. The packaged total is 213 clips, about 409 seconds. The greeting manifest above remains separate. The game reads all lines from assets/voices/lines.json.
