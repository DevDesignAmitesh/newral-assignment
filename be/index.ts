import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import express, { type Response } from "express";
import ffmpeg from "fluent-ffmpeg";
import path from "path";
import fs from "fs";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import { compressVideo } from "./compressVideo";

const app = express();
app.use(express.json());

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const R2_URL = process.env.R2_URL!;
const R2_DEV_URL = process.env.R2_DEV_URL!;
const R2_ACCESS_KEY = process.env.R2_ACCESS_KEY!;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY!;

const S3 = new S3Client({
  region: "auto",
  endpoint: R2_URL,
  credentials: {
    accessKeyId: R2_ACCESS_KEY,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

app.get("/pre-signed-url", async (req, res) => {
  const path = `random-folder/${crypto.randomUUID()}.mp4`;
  const expiresIn = 60 * 60; // 1 hour

  const putUrl = await getSignedUrl(
    S3,
    new PutObjectCommand({
      Bucket: "test",
      Key: path,
    }),
    { expiresIn },
  );

  const finalPath = `${R2_DEV_URL}/${path}`;

  console.log("finalPath", finalPath);
  console.log("putUrl", putUrl);

  res.json({ finalPath, putUrl, path });
});

app.post("/", async (req, res) => {
  try {
    // file = "random-folder/uuid.mp4"
    const { file } = req.body;

    // create uploads folder if not exists
    const uploadsDir = path.join(process.cwd(), "uploads");

    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const localInput = path.join(uploadsDir, "input.mp4");
    const localOutput = path.join(uploadsDir, "compressed.mp4");

    // get object from R2/S3
    const response = await S3.send(
      new GetObjectCommand({
        Bucket: "test",
        Key: file,
      }),
    );

    // save stream locally
    const writer = fs.createWriteStream(localInput);

    await new Promise((resolve, reject) => {
      response.Body?.pipe(writer);

      writer.on("finish", resolve);
      writer.on("error", reject);
    });

    console.log("Video downloaded successfully");

    // compress
    compressVideo(localInput, localOutput, res);
  } catch (err: any) {
    console.error(err);

    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});

app.listen(3000, () => console.log("code is running at 3000"));
