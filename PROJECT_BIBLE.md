# ONE TAKE THEATRE
Project Bible v1.0 — 16 December 2026

## Purpose
Independent sister website to One Take Studio.
Convert pasted scripts into multi-character audio.

## Non-negotiable requirements
- Zero paid APIs or subscriptions.
- Multiple characters with distinct voices.
- Support multiple speech engines.
- Complete audio playback and export.
- Independent repository and website.

## Initial scope
Prioritise functionality over dramatic inflection,
voice refinement, aesthetics and sound effects.

## Development rounds
R1: Open-source research
R2: Speech engine integration
R3: Script input
R4: Automatic character detection
R5: Voice assignment
R6: Ordered dialogue generation
R7: Second speech engine
R8: Mixed-engine dialogue
R9: Playback and export
R10: Complete ten-minute script test

## R2 acceptance criteria
- Speech model loads.
- Male voice generates audio.
- Female voice generates audio.
- Both recordings play sequentially.
- Combined WAV exports.
- No paid API required.

## Checkpoint
R1 preliminary research undertaken.
Repository created and cloned successfully.
R2 functional acceptance user-confirmed on 16 December 2026: model loading, two distinct voices, sequential playback, MP3 and WAV export. Licence verification pending. Next: R3–R6 script parsing, casting and complete scene generation.

## Governance
Master Bible Index and Universal Project Protocol apply.
No unverified claims of successful testing.
Verify software and model licences before release.

## Checkpoint — 16 December 2026
### R2 — Functional acceptance passed
Implementation commit: c44b594.
CEO live browser confirmation:
- Kokoro model loaded.
- Two distinct voices generated.
- Sequential playback successful.
- MP3 and WAV export confirmed.
- No paid speech API required.

Licence verification remains outstanding.

### R3–R6 — Approved requirements
- Paste scripts or upload TXT files.
- Automatically detect characters and scenes.
- Target 20 distinct voices, configurable.
- Allow manual casting overrides.
- Preserve character voices across scenes.
- Exclude stage directions and flag ambiguity.
- Preview parsed dialogue.
- Minimum generation unit: one complete scene.
- Support selected scenes and entire scripts.
- Preserve MP3 and WAV export.

Acceptance fixture: The Last Train.
Three characters, twelve dialogue exchanges.
Verify complete generation, consistent casting,
correct sequencing and independent MP3 playback.

Next action: implement and test R3–R6.

## Checkpoint — 17 December 2026
R3–R6 implementation: parser commit fe7e256, interface commit a1a7ff1. Both files retrieved from main. Three parser test cases passed before commit: Last Train (3 characters, 12 speeches), multiple scenes/multiline dialogue, and ambiguity warnings. CEO reported 'works!' following the live acceptance instructions for script loading, casting, scene generation, playback and MP3 export. Individual live checks were not separately reported. Provisionally accepted; confirm full voice inventory, ambiguous standalone headings, licence conditions and individual export checks before final acceptance. Next: R7 second speech engine, after outstanding checks.

## Checkpoint — 21 December 2026 — sitcom rehearsal upgrade
CEO requested a much better read-through tool while developing a sitcom. Retain free, browser-local Kokoro and 20-character maximum; default to quick sitcom exchanges, with table-read and dramatic pacing. Implemented British/US voice picker (28 named English voice assets, eight British, model inventory documented at https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/tree/main/voices), actual-character dialogue auditions, per-character speed, editable dialogue and pause-before overrides, stage cue display, scene selection, generation progress/cancel, cached unchanged lines, scene/line navigation, preserved cast across reanalysis and generation, silence trimming and combined WAV/MP3 controls. Browser source retained existing pinned Kokoro and LAME dependencies. Node syntax checks and test.mjs passed (Last Train 3 characters/12 lines; scene boundaries, note extraction, unassigned paragraph warnings, pacing, silence trim, PCM timing, WAV header and inventory). Local Chromium launch unavailable: no browser binary installed; real model audition, actual MP3 encode and ten-minute read-through are NOT verified in this environment. R7 second engine, mixed-engine support, licence verification, and live audio acceptance remain OPEN. Next: test on the CEO’s actual sitcom scene, check British voice compatibility, refine parser and pacing from listening; then R7.

Deployment follow-up: Pages run 50700069617 succeeded for 71662e5. Live Chrome displayed the new interface but the test script failed because a stale parser module lacked the new directions field. Added matching version query strings to the studio and its imports, plus defensive defaults for the parser's optional directions/notes. Syntax and regression tests passed again. Await live retest of revised deployment.

Live retest, 21 December: Pages run 50700277542 succeeded for 3c0e0bca068c0593158f897afacfbaf2dca22af1. Chrome after reload displayed the new studio; Test Script produced exactly 3 cast rows, 12 dialogue rows, 1 scene, 1 omitted standalone direction, 28 voice choices, British auto-cast and visible timing controls. Changed Arthur to Daniel at 1.1 speed and started real Kokoro generation; status showed model loading, then browser automation timed out repeatedly while Chrome was busy. Audio generation, actual audition, sound quality, playback/MP3 and full script remain unverified. User-facing site https://boleary1599-wq.github.io/one-take-theatre/ kept open. Acceptance: interface and parser pass; audio performance gate OPEN. Priority next: move Kokoro synthesis off the UI thread or offer a responsive fallback and run a real sitcom scene with a listening test, then address dramatic inflection and R7. No paid services used.
