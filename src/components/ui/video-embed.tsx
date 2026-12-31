"use client";

import React, { useState } from "react";

interface VideoEmbedProps {
  src?: string;
}

// Reads "90", "90s" or "1m30s" as seconds. Null for anything else.
function parseSeconds(value: string | null): number | null {
  const match = value?.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  if (!value || !match) return null;

  const [hours, minutes, seconds] = match
    .slice(1)
    .map((part) => Number(part ?? 0));
  return hours * 3600 + minutes * 60 + seconds;
}

/**
 * The embed player's start and end times, taken from the video's URL: `t` (what
 * YouTube's share button adds) or `start`, and `end`, which only embeds support.
 */
function getTimeParams(url: string): string {
  const source = new URLSearchParams(url.split("?")[1]?.split("#")[0]);
  const times = {
    start: parseSeconds(source.get("t") ?? source.get("start")),
    end: parseSeconds(source.get("end")),
  };

  const params = new URLSearchParams();
  for (const [name, seconds] of Object.entries(times)) {
    if (seconds) params.set(name, String(seconds));
  }

  const query = params.toString();
  return query ? `?${query}` : "";
}

export function VideoEmbed({ src }: VideoEmbedProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  // Extract video ID from various YouTube URL formats
  const extractVideoId = (url: string): string => {
    if (!url) return "";

    // Handle youtu.be format
    if (url.includes("youtu.be")) {
      return url.split("/").pop()?.split("?")[0] || "";
    }

    // Handle youtube.com/watch?v= format
    const match = url.match(/[?&]v=([^&#]+)/);
    if (match) return match[1];

    // Handle youtube.com/embed/ format
    if (url.includes("/embed/")) {
      return url.split("/embed/")[1].split("?")[0];
    }

    // If it appears to already be an ID, return it
    if (/^[a-zA-Z0-9_-]{11}$/.test(url)) {
      return url;
    }

    return "";
  };

  if (!src) return null;

  const videoId = extractVideoId(src);

  if (!videoId) {
    return (
      <div className="bg-red-100 dark:bg-red-900 p-4 rounded my-4">
        Invalid YouTube URL
      </div>
    );
  }

  return (
    <div
      className="relative overflow-hidden rounded-md border border-rule my-8"
      style={{ paddingBottom: "56.25%" }}
    >
      {!isLoaded && (
        <div
          className="absolute inset-0 bg-surface-raised flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="animate-pulse flex flex-col items-center">
            <svg
              className="w-16 h-16 text-red-600"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z" />
            </svg>
            <p className="mt-2">Loading video...</p>
          </div>
        </div>
      )}
      <iframe
        className="absolute top-0 left-0 w-full h-full"
        width="560"
        height="315"
        src={`https://www.youtube.com/embed/${videoId}${getTimeParams(src)}`}
        title="YouTube video player"
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        onLoad={() => setIsLoaded(true)}
      ></iframe>
    </div>
  );
}
