"use client";

/**
 * Player for a video file we host ourselves (the intro film). It starts by itself when it scrolls into view,
 * plays once and stops on the poster, and never has sound: the hosted files have no audio track and the
 * player has no sound control. It pauses when scrolled away. If the visitor prefers reduced motion it
 * waits for a press instead.
 * Nothing is downloaded until the section is near the screen, because the video tag uses preload="none".
 */
import { ArrowsOut, Pause, Play } from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconSwap } from "./ui";

const fmt = (s: number) => {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, "0")}`;
};

export function FilmPlayer({
  webm,
  mp4,
  poster,
  title,
  durationHint,
}: {
  webm: string;
  mp4: string;
  poster: string;
  title: string;
  /** Length in seconds, shown before the browser has read the file. */
  durationHint: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const userPaused = useRef(false);
  const finished = useRef(false); // once it has played to the end, scrolling back never restarts it
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(durationHint);

  // Autoplay when the film is on screen, pause when it is not. Reduced motion means the visitor starts it.
  useEffect(() => {
    const el = box.current;
    const v = video.current;
    if (!el || !v) return;
    v.muted = true;
    v.defaultMuted = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (!reduced && !userPaused.current && !finished.current) void v.play().catch(() => {});
        } else {
          v.pause();
        }
      },
      { threshold: 0.35, rootMargin: "100px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const togglePlay = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      userPaused.current = false;
      finished.current = false;
      void v.play().catch(() => {});
    } else {
      userPaused.current = true;
      v.pause();
    }
  }, []);

  const seekTo = useCallback(
    (t: number) => {
      const v = video.current;
      if (!v) return;
      v.currentTime = Math.max(0, Math.min(dur, t));
      setPos(v.currentTime);
    },
    [dur],
  );

  const onSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    seekTo(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * dur);
  };

  const fullscreen = () => {
    const el = box.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLButtonElement && e.key === " ") return; // a focused button handles its own press
    if (e.key === " " || e.key === "k") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "ArrowRight") seekTo(pos + 5);
    else if (e.key === "ArrowLeft") seekTo(pos - 5);
  };

  return (
    <div ref={box} className="player film" data-started={started} data-always="false" tabIndex={0} onKeyDown={onKey} role="group" aria-label={`Video player: ${title}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="player-poster" src={poster} alt="" width={1280} height={720} decoding="async" />
      <video
        ref={video}
        className="film-video"
        muted
        playsInline
        preload="none"
        aria-label={title}
        onPlay={() => {
          setPlaying(true);
          setStarted(true);
          setEnded(false);
        }}
        onPause={() => setPlaying(false)}
        onEnded={(e) => {
          finished.current = true;
          setPlaying(false);
          setStarted(false);
          setEnded(true);
          setPos(0);
          e.currentTarget.currentTime = 0;
        }}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration || durationHint)}
        onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)}
      >
        <source src={webm} type="video/webm" />
        <source src={mp4} type="video/mp4" />
      </video>
      <button type="button" className="player-hit" onClick={togglePlay} aria-label={playing ? `Pause ${title}` : `Play ${title}`} tabIndex={-1} />
      {!started ? (
        <span className="film-play" aria-hidden>
          <Play weight="fill" size={30} />
          <span>{ended ? "Replay the intro" : "Play the intro"}</span>
        </span>
      ) : null}
      {started && !playing ? (
        <span className="player-paused" aria-hidden>
          <Play weight="fill" size={26} />
        </span>
      ) : null}
      <div className="player-bar">
        <button type="button" className="player-btn" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
          <IconSwap on={playing} onIcon={<Pause weight="fill" size={18} />} offIcon={<Play weight="fill" size={18} style={{ marginLeft: 2 }} />} />
        </button>
        <div
          className="player-progress"
          role="slider"
          tabIndex={0}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(dur)}
          aria-valuenow={Math.round(pos)}
          aria-valuetext={`${fmt(pos)} of ${fmt(dur)}`}
          onClick={onSeekClick}
        >
          <span style={{ transform: `scaleX(${dur ? Math.min(1, pos / dur) : 0})` }} />
        </div>
        <span className="player-time num">
          {fmt(pos)} / {fmt(dur)}
        </span>
        <button type="button" className="player-btn" onClick={fullscreen} aria-label="Full screen">
          <ArrowsOut weight="bold" size={18} />
        </button>
      </div>
    </div>
  );
}
