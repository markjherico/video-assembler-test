const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
const ffprobePath = require('ffprobe-static').path;
const path = require('path');
const fs = require('fs');

const ASSETS = {
  images: ['image1.jpg', 'image2.jpg', 'image3.jpg'],
  voice: 'voice.mp3',
  music: 'music.mp3',
  captions: 'captions.srt',
};

const OUTPUT = 'output.mp4';
const WIDTH = 1920;
const HEIGHT = 1080;
const CROSSFADE = 0.5;
const MUSIC_VOLUME = 0.18;

ffmpeg.setFfmpegPath(ffmpegPath);
ffmpeg.setFfprobePath(ffprobePath);

function getAudioDuration(filePath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) return reject(err);
      resolve(metadata.format.duration);
    });
  });
}

function escapeSubtitlePath(filePath) {
  return path.resolve(filePath).replace(/\\/g, '/').replace(':', '\\:');
}

async function main() {
  console.log('🎬 Video Assembler starting...\n');

  const requiredFiles = [
    ...ASSETS.images,
    ASSETS.voice,
    ASSETS.music,
    ASSETS.captions,
  ];

  for (const file of requiredFiles) {
    if (!fs.existsSync(file)) {
      console.error(`❌ Missing file: ${file}`);
      process.exit(1);
    }
  }

  if (fs.existsSync(OUTPUT)) {
    fs.unlinkSync(OUTPUT);
  }

  const voiceDuration = await getAudioDuration(ASSETS.voice);
  console.log(`✔ Voice duration: ${voiceDuration.toFixed(2)}s`);

  const imageCount = ASSETS.images.length;

  // Each source clip is slightly longer because crossfades overlap.
  // Total output duration = (clipDuration * 3) - (crossfade * 2)
  const clipDuration = (voiceDuration + CROSSFADE * (imageCount - 1)) / imageCount;

  const xfade1Offset = clipDuration - CROSSFADE;
  const xfade2Offset = clipDuration * 2 - CROSSFADE * 2;

  const captionsPath = escapeSubtitlePath(ASSETS.captions);

  const scaleFilter =
    `scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase,` +
    `crop=${WIDTH}:${HEIGHT},setsar=1,format=yuv420p`;

  const filter = [
    `[0:v]${scaleFilter},trim=duration=${clipDuration},setpts=PTS-STARTPTS[v0]`,
    `[1:v]${scaleFilter},trim=duration=${clipDuration},setpts=PTS-STARTPTS[v1]`,
    `[2:v]${scaleFilter},trim=duration=${clipDuration},setpts=PTS-STARTPTS[v2]`,

    `[v0][v1]xfade=transition=fade:duration=${CROSSFADE}:offset=${xfade1Offset}[xf1]`,
    `[xf1][v2]xfade=transition=fade:duration=${CROSSFADE}:offset=${xfade2Offset}[video_base]`,

    `[video_base]subtitles='${captionsPath}'[video]`,

    `[4:a]volume=${MUSIC_VOLUME}[music_low]`,
    `[3:a][music_low]amix=inputs=2:duration=first:dropout_transition=0[audio]`,
  ].join(';');

  console.log('⚙ Building video...');

  ffmpeg()
    .input(ASSETS.images[0])
    .inputOptions(['-loop 1', '-t', String(clipDuration)])

    .input(ASSETS.images[1])
    .inputOptions(['-loop 1', '-t', String(clipDuration)])

    .input(ASSETS.images[2])
    .inputOptions(['-loop 1', '-t', String(clipDuration)])

    .input(ASSETS.voice)
    .input(ASSETS.music)

    .complexFilter(filter)
    .outputOptions([
      '-map [video]',
      '-map [audio]',
      '-t', String(voiceDuration),
      '-c:v libx264',
      '-preset fast',
      '-crf 20',
      '-c:a aac',
      '-b:a 192k',
      '-r 30',
      '-pix_fmt yuv420p',
      '-movflags +faststart',
      '-shortest',
    ])
    .output(OUTPUT)
    .on('start', () => console.log('▶ FFmpeg started'))
    .on('end', () => console.log(`\n✅ Done! Output saved to: ${OUTPUT}`))
    .on('error', (err, stdout, stderr) => {
      console.error('\n❌ FFmpeg error:', err.message);
      console.error(stderr);
      process.exit(1);
    })
    .run();
}

main();