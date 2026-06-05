# Video Assembler

Assembles 3 images + voiceover + background music + subtitles into a single `output.mp4` using Node.js and FFmpeg.

## Requirements

- Node.js v18+
- FFmpeg installed on your system ([ffmpeg.org](https://ffmpeg.org/download.html))

## Setup

```bash
npm install
```

## Assets

Place these files in the same folder as `index.js`:

```
image1.jpg
image2.jpg
image3.jpg
voice.mp3
music.mp3
captions.srt
```

## Run

```bash
node index.js
```

Output will be saved as `output.mp4` in the same folder.

---

## My Approach

I used `fluent-ffmpeg` as a wrapper around FFmpeg to keep the Node.js code readable, with `ffprobe` to read the voiceover duration programmatically.

The core of the script is a single `filter_complex` pipeline:

1. Each image is scaled and padded to 1920x1080 (preserving aspect ratio), then looped and trimmed to exactly 1/3 of the voice duration.
2. The 3 image clips are chained with `xfade` transitions (0.5s fade) — the offset for each transition is calculated from the clip duration so timing is always correct regardless of voice length.
3. The background music is lowered to 18% volume using a `volume` filter, then blended with the voiceover using `amix`.
4. Captions from `captions.srt` are burned directly into the video using FFmpeg's `subtitles` filter.

**What I found tricky:** The `xfade` offset math — the second transition offset has to account for the crossfade duration of the first transition, otherwise the timing drifts. Also making sure the subtitle filter path is escaped correctly on Windows (backslashes in paths break FFmpeg's filter syntax).

**How I'd improve it with more time:**
- Add a `--input` CLI flag so assets folder can be passed as an argument
- Add per-image duration support instead of equal splits
- Support video clips as inputs, not just images
- Add a render queue (BullMQ) for batch processing multiple videos
- Write unit tests for the filter_complex builder function
