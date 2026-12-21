"use client";

import { useEffect, useRef, useState } from "react";
import { Box, Maximize2, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ArkanaSpinner } from "@/components/ui/arkana-spinner";
import { EmbedCard } from "./embed-card";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Load an embed when it comes within this distance of the viewport, and
 * unmount it (freeing its WebGL context) once it is further away. */
const VIEWPORT_MARGIN = "100% 0px";

/** Placeholder height until the embed renders, so the page doesn't jump. */
const PLACEHOLDER_HEIGHT = 360;

type Cleanup = () => void;

/** A path under /embeds/ without the extension, e.g. "math/some-post/cube". */
export function isValidInteractiveSrc(src: string | undefined): src is string {
  return !!src && /^[a-z0-9][\w-]*(\/[a-z0-9][\w-]*)*$/i.test(src);
}

function loadEmbed(src: string): Promise<(el: HTMLElement) => unknown> {
  const url = `${BASE_PATH}/embeds/${src}.js`;
  // The embeds are built separately (scripts/build-embeds.mjs) into public/,
  // so the bundlers must leave this import alone and let the browser do it.
  return import(
    /* webpackIgnore: true */ /* turbopackIgnore: true */ /* @vite-ignore */ url
  ).then((module: { mount?: unknown }) => {
    if (typeof module.mount !== "function") {
      throw new Error(`${url} does not export a mount(el) function`);
    }
    return module.mount as (el: HTMLElement) => unknown;
  });
}

interface InteractiveProps {
  src?: string;
  title?: string;
}

/**
 * Interactive embed (three.js scene, custom visualization, any JS) built from
 * arkana-content/embeds/<src>.ts. The embed's module exports
 * `mount(el)`, which renders into `el` and may return a cleanup function.
 */
export function Interactive({ src, title }: InteractiveProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"idle" | "ready" | "error">("idle");
  const [fullscreen, setFullscreen] = useState(false);

  // Escape (or the browser's own UI) can leave fullscreen too, so follow the
  // document instead of keeping our own flag.
  useEffect(() => {
    const sync = () =>
      setFullscreen(
        !!cardRef.current && document.fullscreenElement === cardRef.current
      );
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggleFullscreen = () => {
    if (fullscreen) void document.exitFullscreen?.();
    else void cardRef.current?.requestFullscreen?.();
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !isValidInteractiveSrc(src)) return;

    let active = false;
    let cleanup: Cleanup | undefined;
    // Bumped on every unmount, so a load that finishes late is ignored.
    let generation = 0;

    const mount = () => {
      const current = generation;
      loadEmbed(src)
        .then((mountEmbed) => {
          if (current !== generation) return;
          const result = mountEmbed(host);
          cleanup = typeof result === "function" ? (result as Cleanup) : undefined;
          host.style.minHeight = "";
          setStatus("ready");
        })
        .catch((error: unknown) => {
          if (current !== generation) return;
          console.error(`[interactive] ${src}:`, error);
          setStatus("error");
        });
    };

    const unmount = () => {
      generation++;
      // Keep the space it took, so content above the reader doesn't move.
      if (host.offsetHeight > 0) host.style.minHeight = `${host.offsetHeight}px`;
      try {
        cleanup?.();
      } catch (error) {
        console.error(`[interactive] ${src} cleanup:`, error);
      }
      cleanup = undefined;
      host.replaceChildren();
      setStatus("idle");
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !active) {
          active = true;
          mount();
        } else if (!entry.isIntersecting && active) {
          active = false;
          unmount();
        }
      },
      { rootMargin: VIEWPORT_MARGIN }
    );
    observer.observe(host);

    return () => {
      observer.disconnect();
      if (active) unmount();
    };
  }, [src]);

  if (!isValidInteractiveSrc(src)) {
    return (
      <div className="not-prose my-8 rounded-md border border-rule-strong bg-surface-raised p-4 text-sm text-ink-muted">
        Invalid interactive embed source: <code>{src}</code>
      </div>
    );
  }

  return (
    // The whole card goes fullscreen, header included, so the button to leave
    // it stays on screen.
    <EmbedCard
      ref={cardRef}
      label={title || "Interactive"}
      icon={<Box />}
      className={fullscreen ? "my-0 flex flex-col rounded-none border-0" : undefined}
      actions={
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleFullscreen}
          aria-label={fullscreen ? "Exit fullscreen" : "View embed fullscreen"}
          title={fullscreen ? "Exit fullscreen" : "Fullscreen"}
        >
          {fullscreen ? <Minimize2 /> : <Maximize2 />}
        </Button>
      }
    >
      <div className={fullscreen ? "relative flex min-h-0 flex-1 flex-col" : "relative"}>
        {/* The embed owns this element's children; React never renders into it. */}
        <div
          ref={hostRef}
          data-interactive={src}
          className={fullscreen ? "flex-1 bg-surface-page" : "bg-surface-page"}
          style={{ minHeight: PLACEHOLDER_HEIGHT }}
        />
        {status !== "ready" && (
          <div
            className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-ink-muted"
            aria-hidden={status === "idle"}
          >
            {status === "idle" ? (
              <ArkanaSpinner size={32} />
            ) : (
              "This interactive demo couldn't load."
            )}
          </div>
        )}
      </div>
    </EmbedCard>
  );
}
