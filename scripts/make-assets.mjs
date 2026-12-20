// Generates the web-ready brand images from the files in public/brand.
import sharp from "sharp";
import { readFileSync } from "node:fs";

await sharp("design/badge-src.png").resize({ width: 1000 }).webp({ quality: 86 }).toFile("public/brand/made-with-framesflow.webp");
const svg = readFileSync("public/favicon.svg");
await sharp(svg, { density: 600 }).resize(180, 180).png().toFile("public/apple-touch-icon.png");
await sharp(svg, { density: 600 }).resize(512, 512).png().toFile("public/icon-512.png");
await sharp(svg, { density: 600 }).resize(192, 192).png().toFile("public/icon-192.png");
await sharp("public/video/ff-logo-sting-poster.jpg").webp({ quality: 82 }).toFile("public/video/ff-logo-sting-poster.webp");
console.log("assets written");
