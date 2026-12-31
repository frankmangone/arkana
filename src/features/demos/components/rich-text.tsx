import { Check, X } from "lucide-react";
import { LatexText } from "@/components/ui/latex-text";
import type { Note } from "../types";

export function RichText({ text }: { text: string }) {
  return <LatexText unwrap>{text}</LatexText>;
}

export function NoteText({ text, ok }: Note) {
  return (
    <span>
      <RichText text={text} />
      {ok === true && (
        <Check
          role="img"
          aria-label="matches"
          className="ml-1.5 inline size-[1.1em] align-[-0.2em] text-[hsl(140,60%,55%)]"
        />
      )}
      {ok === false && (
        <X
          role="img"
          aria-label="does not match"
          className="ml-1.5 inline size-[1.1em] align-[-0.2em] text-[hsl(350,85%,65%)]"
        />
      )}
    </span>
  );
}
