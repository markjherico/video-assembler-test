# Video Assembler

A Node.js and FFmpeg-based video rendering pipeline that assembles images, voiceover audio, background music, and subtitles into a single rendered MP4 video.

## Overview

This project was created as part of a video rendering test task.

The script automatically:

- Detects the duration of the voiceover track
- Splits image display time evenly across the full narration length
- Applies crossfade transitions between images
- Mixes voiceover and background music
- Burns subtitles directly into the final video
- Exports a 1920x1080 MP4 file

## Input Assets

Required files:

```
image1.jpg
image2.jpg
image3.jpg
voice.mp3
music.mp3
captions.srt
```

## Output

```
output.mp4
```

## Technical Details

### Video

- Resolution: 1920x1080
- Format: MP4 (H.264)
- Frame Rate: 30 FPS
- Crossfade Duration: 0.5 seconds

### Audio

- Voiceover used as the primary audio track
- Background music mixed underneath at reduced volume
- Audio exported as AAC

### Subtitles

- SRT subtitles are burned directly into the video using FFmpeg subtitle filters

## Installation

Install dependencies:

```bash
npm install
```

## Run

Generate the final video:

```bash
node index.js
```

The rendered file will be saved as:

```bash
output.mp4
```

## Approach

The application first reads the duration of the voiceover track using FFprobe.

The total voice duration is divided equally among the three source images. FFmpeg's filter_complex pipeline is then used to:

1. Scale and fit images to 1920x1080
2. Create image clips with equal durations
3. Apply crossfade transitions
4. Burn subtitles
5. Mix voiceover and background music
6. Render the final output video

## Challenges

One of the key challenges was synchronizing image timing with the narration length while keeping transition durations consistent and ensuring that subtitle rendering remained compatible across environments.

## Future Improvements

- Support any number of images
- Command-line configuration options
- Additional transition effects
- Automatic subtitle styling options
- Batch rendering support

## Author

Mark Jherico Magno

GitHub:
https://github.com/markjherico