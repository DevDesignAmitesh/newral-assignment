import express from "express";
import multer, { type FileFilterCallback } from "multer";
import ffmpeg from "fluent-ffmpeg";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import path from "path";
import fs from "fs";
// import { transcodeVideo } from "./transcodeVideo";

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const app = express();
const PORT = 3001;

// Set up storage engine
const storage = multer.diskStorage({
  destination: './uploads/',
  filename: function(req, file, cb) {
    cb(null, file.fieldname + '-' + Date.now() + path.extname(file.originalname));
  }
});

// Init upload
const upload = multer({
  storage: storage,
  limits: { fileSize: 100000000 }, // Limit file size to 100MB
  fileFilter: function(req, file, cb) {
    checkFileType(file, cb);
  }
}).single('video');

// Check file type
function checkFileType(file: Express.Multer.File, cb: FileFilterCallback) {
  // Allowed file extensions
  const filetypes = /mp4|mov|avi|mkv/;
  // Check extension
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  // Check mime type
  const mimetype = filetypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb('Error: Videos Only!' as any);
  }
}

// Transcode video function
function transcodeVideo(inputPath: string, outputPath: string, resolution: any) {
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

// Set up the POST route to handle file uploads and transcoding
app.post('/upload', (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      res.status(400).send({ msg: err });
    } else {
      if (req.file == undefined) {
        res.status(400).send({ msg: 'No file selected!' });
      } else {
        const inputPath = path.join(__dirname, req.file.path);
        const outputPaths = [
          { path: path.join(__dirname, 'uploads', `720p-${req.file.filename}`), resolution: '1280x720' },
          { path: path.join(__dirname, 'uploads', `480p-${req.file.filename}`), resolution: '854x480' },
          { path: path.join(__dirname, 'uploads', `360p-${req.file.filename}`), resolution: '640x360' },
        ];

        try {
          await Promise.all(outputPaths.map(output => transcodeVideo(inputPath, output.path, output.resolution)));
          res.status(200).send({
            msg: 'File uploaded and transcoded!',
            files: outputPaths.map(output => output.path)
          });
        } catch (transcodeError) {
          res.status(500).send({ msg: 'Error transcoding video', error: transcodeError.message });
        }
      }
    }
  });
});

app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
