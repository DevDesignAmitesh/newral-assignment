import ffmpeg from "fluent-ffmpeg";
import path from "path";
import { type Response } from "express";

export const compressVideo = (
  inputPath: string,
  outputPath: string,
  res: Response,
) => {
  ffmpeg(inputPath)
    .output(path.join(__dirname, "uploads", outputPath))
    .videoCodec("libx264")
    .size("50%")
    .on("end", () => {
      console.log("Compression completed!");
      res.send("Video uploaded and compressed successfully!");
    })
    .on("error", (err) => {
      console.error("Compression failed:", err);
      res.status(500).send("Compression failed.");
    })
    .run();
};