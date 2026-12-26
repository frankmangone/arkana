import { Children, HTMLAttributes, isValidElement } from "react";
import { KeyConcepts, KeyConceptsDictionary } from "./key-concepts";
import { VideoEmbed } from "./video-embed";
import { Interactive } from "./embed/interactive";

interface DivSwitchProps extends HTMLAttributes<HTMLDivElement> {
  "data-src"?: string;
  "data-title"?: string;
  keyConceptsDictionary?: KeyConceptsDictionary;
}

/**
 * Div - A selection layer for special div types
 * Handles video-embed, interactive-embed and key-concepts divs, and falls back to default div rendering
 * @param className - The class name of the div
 * @param dataSrc - The data-src attribute of the div
 * @param props - The props of the div
 * @returns The div component
 */
export function DivSwitch({
  className,
  "data-src": dataSrc,
  "data-title": dataTitle,
  keyConceptsDictionary,
  ...props
}: DivSwitchProps) {
  // Handle video-embed divs
  if (className?.includes("video-embed")) {
    return <VideoEmbed src={dataSrc || undefined} />;
  }

  // Handle interactive-embed divs (three.js scenes, visualizations, any JS)
  if (className?.includes("interactive-embed")) {
    return <Interactive src={dataSrc} title={dataTitle} />;
  }

  // Handle key-concepts divs: each child <div class="concept"> is one card
  if (className?.split(/\s+/).includes("key-concepts")) {
    if (!keyConceptsDictionary) return null;
    const elements = Children.toArray(props.children).filter(isValidElement);
    const concepts = elements.filter((el) =>
      String((el.props as { className?: string }).className ?? "")
        .split(/\s+/)
        .includes("concept")
    );
    return (
      <KeyConcepts
        title={dataTitle}
        cards={concepts.length > 0 ? concepts : elements}
        dictionary={keyConceptsDictionary}
      />
    );
  }

  // Default div handling
  return <div className={className} {...props} />;
}
