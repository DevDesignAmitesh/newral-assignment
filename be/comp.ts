import express from "express";
import multer from "multer";
import ffmpeg from "fluent-ffmpeg";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import path from "path";
import fs from "fs";
import { transcodeVideo } from "./transcodeVideo";

const app = express();
app.use(express.json());

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

// create uploads folder
const uploadsDir = path.join(process.cwd(), "uploads");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// multer setup
const storage = multer.diskStorage({
  destination: (_, __, cb) => {
    cb(null, uploadsDir);
  },

  filename: (_, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({ storage });

app.post("/compress", upload.single("video"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No video uploaded",
      });
    }

    const inputPath = req.file.path;

    const outputPath = path.join(uploadsDir, `compressed-${req.file.filename}`);

    ffmpeg(inputPath)
      .output(outputPath)
      .videoCodec("libx264")
      .outputOptions("-crf 28")
      .on("start", (cmd) => {
        console.log("FFmpeg command:", cmd);
      })
      .on("end", () => {
        console.log("Compression completed");

        res.json({
          success: true,
          original: inputPath,
          compressed: outputPath,
        });
      })
      .on("error", (err) => {
        console.error("Compression failed:", err);

        res.status(500).json({
          success: false,
          error: err.message,
        });
      })
      .run();
  } catch (err: any) {
    console.error(err);

    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});


// const data = fs.readFileSync("uploads/compressed-1781083385269-Excalidraw Clone - Google Chrome 2025-11-09 11-09-56.mp4")
// console.log("data", data)

