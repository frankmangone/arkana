import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { VideoEmbed } from "./video-embed";

const EMBED = "https://www.youtube.com/embed/ydmPh4MXT3g";

function embedUrl(src: string) {
  render(<VideoEmbed src={src} />);
  return screen.getByTitle("YouTube video player").getAttribute("src");
}

describe("VideoEmbed", () => {
  it.each([
    ["https://www.youtube.com/watch?v=ydmPh4MXT3g", EMBED],
    ["https://www.youtube.com/watch?v=ydmPh4MXT3g&t=24s", `${EMBED}?start=24`],
    [
      "https://www.youtube.com/watch?v=ydmPh4MXT3g&t=24s&end=27",
      `${EMBED}?start=24&end=27`,
    ],
    [
      "https://www.youtube.com/watch?v=ydmPh4MXT3g&start=24&end=27",
      `${EMBED}?start=24&end=27`,
    ],
    ["https://youtu.be/ydmPh4MXT3g?t=1m30s", `${EMBED}?start=90`],
    ["https://www.youtube.com/watch?v=ydmPh4MXT3g&t=soon", EMBED],
  ])("turns %s into %s", (src, expected) => {
    expect(embedUrl(src)).toBe(expected);
  });
});
