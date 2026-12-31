import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import enDictionary from "@/lib/dictionaries/en.json";
import type { Writer } from "@/lib/writers";
import { WritersPage } from "./index";

const writer: Writer = {
  slug: "ada",
  name: "Ada Lovelace",
  imageUrl: "/images/writers/ada/full-size.png",
  avatarUrl: "/images/writers/ada/avatar.png",
  bio: { en: "Wrote the first program.", es: "Escribió el primer programa." },
  social: { github: "https://github.com/ada" },
};

const hidden: Writer = {
  ...writer,
  slug: "hidden",
  name: "Hidden Writer",
  visible: false,
};

function renderPage(writers: Writer[], lang = "en") {
  return render(
    <WritersPage lang={lang} dictionary={enDictionary} writers={writers} />
  );
}

describe("WritersPage", () => {
  it("uses the same header as the other index pages", () => {
    const { container } = renderPage([writer]);

    expect(
      screen.getByRole("heading", { level: 1, name: "Writers" })
    ).toHaveClass("text-primary-750");
    expect(container.querySelector(".brand-hero")).toBeNull();
  });

  it("introduces each writer with a link, a bio and social links", () => {
    renderPage([writer], "es");

    expect(screen.getByRole("link", { name: "Ada Lovelace" })).toHaveAttribute(
      "href",
      "/es/writers/ada"
    );
    expect(
      screen.getByText("Escribió el primer programa.")
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/ada"
    );
  });

  it("leaves hidden writers out", () => {
    renderPage([writer, hidden]);

    expect(screen.queryByText("Hidden Writer")).not.toBeInTheDocument();
  });

  it("says so when there is nobody to show", () => {
    renderPage([hidden]);

    expect(screen.getByText("No writers found")).toBeInTheDocument();
  });
});
