// @vitest-environment node
import { mkdtemp, mkdir, rm, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolveImageSizes } from "./image-sizes";

let dir: string;

const blank = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "white" } });

beforeAll(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "image-sizes-"));
  await mkdir(path.join(dir, "images"));
  await blank(40, 10).png().toFile(path.join(dir, "images/wide.png"));
  await blank(40, 10)
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toFile(path.join(dir, "images/sideways.jpg"));
  await writeFile(path.join(dir, "images/broken.png"), "not an image");
});

afterAll(() => rm(dir, { recursive: true, force: true }));

describe("resolveImageSizes", () => {
  it("reads the size of images in HTML and markdown", async () => {
    expect(
      await resolveImageSizes('<img src="/images/wide.png" />', dir)
    ).toEqual({ "/images/wide.png": { width: 40, height: 10 } });
    expect(await resolveImageSizes("![a](/images/wide.png)", dir)).toEqual({
      "/images/wide.png": { width: 40, height: 10 },
    });
  });

  it("swaps the sides of photos that are displayed rotated", async () => {
    expect(
      await resolveImageSizes('<img src="/images/sideways.jpg" />', dir)
    ).toEqual({ "/images/sideways.jpg": { width: 10, height: 40 } });
  });

  it("skips missing and unreadable images", async () => {
    expect(
      await resolveImageSizes(
        '<img src="/images/nope.png" /><img src="/images/broken.png" />',
        dir
      )
    ).toEqual({});
  });
});
