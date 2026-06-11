import ffmpeg from "fluent-ffmpeg";
import path from "path";

// resolution => { path: path.join(__dirname, 'uploads', `720p-${req.file.filename}`), resolution: '1280x720' },

export function transcodeVideo(inputPath: string, outputPath: string, resolution: any) {
  return new Promise<void>((resolve, reject) => {
    ffmpeg(inputPath)
      .output(outputPath)
      .videoCodec('libx264')
      .size(resolution)
      .on('end', () => {
        console.log(`File has been transcoded to ${resolution}`);
        resolve();
      })
      .on('error', (err) => {
        console.error(`Error transcoding file: ${err.message}`);
        reject(err);
      })
      .run();
  });
}