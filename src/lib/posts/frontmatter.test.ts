import { describe, expect, it } from "vitest";
import { parseFrontmatter } from "./frontmatter";

const post = (body: string) => `---\ntitle: T\n---\n${body}`;

describe("parseFrontmatter draft-end marker", () => {
  it("drops everything after <draft-end />", () => {
    const { content } = parseFrontmatter(post("Intro\n\n<draft-end />\n\nSecret"));
    expect(content).toContain("Intro");
    expect(content).not.toContain("Secret");
    expect(content).not.toContain("draft-end");
  });

  it("accepts spacing variants of the tag", () => {
    for (const tag of ["<draft-end/>", "<draft-end>", "<draft-end  />"]) {
      const { content } = parseFrontmatter(post(`Intro\n${tag}\nSecret`));
      expect(content).not.toContain("Secret");
    }
  });

  it("cuts at the first marker when there are several", () => {
    const { content } = parseFrontmatter(
      post("A\n<draft-end />\nB\n<draft-end />\nC")
    );
    expect(content).toContain("A");
    expect(content).not.toContain("B");
  });

  it("leaves posts without the marker untouched", () => {
    const { content } = parseFrontmatter(post("Intro\n\nMore"));
    expect(content).toContain("More");
  });

  it("bases reading time on the kept part only", () => {
    const long = Array(2500).fill("word").join(" ");
    const { data } = parseFrontmatter(post(`short\n<draft-end />\n${long}`));
    expect(data.readingTime).toBe("1 min");
  });
});
