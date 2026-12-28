import path from "path";
import sharp from "sharp";

export interface ImageSize {
  width: number;
  height: number;
}

/** Real pixel size of each local image, keyed by its src ("/images/..."). */
export type ImageSizes = Record<string, ImageSize>;

const LOCAL_IMAGE = /\/images\/[^\s"')\]>]+/g;

/** EXIF orientations from 5 up are rotated a quarter turn when displayed. */
const FIRST_SIDEWAYS_ORIENTATION = 5;

async function readSize(file: string): Promise<ImageSize | undefined> {
  try {
    const { width, height, orientation = 1 } = await sharp(file).metadata();
    if (!width || !height) return undefined;
    return orientation >= FIRST_SIDEWAYS_ORIENTATION
      ? { width: height, height: width }
      : { width, height };
  } catch {
    // Missing or unreadable: the page still renders, without a reserved space.
    return undefined;
  }
}

/**
 * Sizes of the local images a post uses, read from the files at build time.
 * With them the browser reserves the right space before an image loads, so
 * the text (and any section being jumped to) doesn't move when it does.
 */
export async function resolveImageSizes(
  content: string,
  publicDir = path.join(process.cwd(), "public")
): Promise<ImageSizes> {
  const srcs = [...new Set(content.match(LOCAL_IMAGE) ?? [])];
  const entries = await Promise.all(
    srcs.map(async (src) => {
      const size = await readSize(path.join(publicDir, src));
      return size ? ([src, size] as const) : undefined;
    })
  );
  return Object.fromEntries(entries.filter((entry) => entry !== undefined));
}
