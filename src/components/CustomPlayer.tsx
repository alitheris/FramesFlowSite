"use client";

/**
 * Custom YouTube player. It always starts muted and looping so it can autoplay in every browser.
 * Press the sound button to hear it. The YouTube iframe controls are hidden and replaced with ours.
 */
import { ArrowsOut, Pause, Play, SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconSwap } from "./ui";

type YTPlayer = {
  playVideo(): void;
  pauseVideo(): void;
  mute(): void;
  unMute(): void;
  setVolume(v: number): void;
  isMuted(): boolean;
  getCurrentTime(): number;
  getDuration(): number;
  seekTo(s: number, allowSeekAhead: boolean): void;
  getPlayerState(): number;
  loadVideoById(id: string): void;
  destroy(): void;
};

declare global {
  interface Window {
    YT?: { Player: new (el: HTMLElement | string, opts: unknown) => YTPlayer };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<void> | null = null;
function loadApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject();
  if (window.YT?.Player) return Promise.resolve();
  if (!apiPromise) {
    apiPromise = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        resolve();
      };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.async = true;
      document.head.appendChild(s);
    });
  }
  return apiPromise;
}

const fmt = (s: number) => {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, "0")}`;
};

export function CustomPlayer({ youtubeId, title, className = "", controlsAlways = false }: { youtubeId: string; title: string; className?: string; controlsAlways?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const idRef = useRef(youtubeId);
  const userPaused = useRef(false);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(0);
  const [started, setStarted] = useState(false);
  const [visible, setVisible] = useState(false);

  // Load the player only once the box is near the viewport.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setVisible(e.isIntersecting);
      },
      { threshold: 0.25, rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || player.current || !mount.current) return;
    let cancelled = false;
    loadApi().then(() => {
      if (cancelled || !window.YT || !mount.current) return;
      const holder = document.createElement("div");
      mount.current.appendChild(holder);
      player.current = new window.YT.Player(holder, {
        host: "https://www.youtube-nocookie.com",
        videoId: idRef.current,
        playerVars: { autoplay: 1, mute: 1, controls: 0, modestbranding: 1, rel: 0, playsinline: 1, disablekb: 1, fs: 0, iv_load_policy: 3, cc_load_policy: 0, loop: 0, origin: window.location.origin },
        events: {
          onReady: (e: { target: YTPlayer }) => {
            e.target.mute();
            e.target.playVideo();
            setReady(true);
            setDur(e.target.getDuration());
          },
          onStateChange: (e: { data: number; target: YTPlayer }) => {
            if (e.data === 1) {
              setPlaying(true);
              setStarted(true);
              setDur(e.target.getDuration());
            } else if (e.data === 2) setPlaying(false);
            else if (e.data === 0) {
              e.target.seekTo(0, true);
              e.target.playVideo();
            }
          },
        },
      });
    });
    return () => {
      cancelled = true;
    };
  }, [visible]);

  // Switch video without rebuilding the player.
  useEffect(() => {
    idRef.current = youtubeId;
    if (player.current && ready) {
      setStarted(false);
      setPos(0);
      player.current.loadVideoById(youtubeId);
      if (muted) player.current.mute();
      userPaused.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [youtubeId]);

  useEffect(() => () => player.current?.destroy(), []);

  // Pause when scrolled away, resume when back (unless the visitor paused).
  useEffect(() => {
    const p = player.current;
    if (!p || !ready) return;
    if (!visible) p.pauseVideo();
    else if (!userPaused.current) p.playVideo();
  }, [visible, ready]);

  useEffect(() => {
    if (!ready || !playing) return;
    const t = setInterval(() => {
      const p = player.current;
      if (p) setPos(p.getCurrentTime());
    }, 250);
    return () => clearInterval(t);
  }, [ready, playing]);

  const toggleMute = useCallback(() => {
    const p = player.current;
    if (!p) return;
    if (p.isMuted()) {
      p.unMute();
      p.setVolume(100);
      setMuted(false);
    } else {
      p.mute();
      setMuted(true);
    }
  }, []);

  const togglePlay = useCallback(() => {
    const p = player.current;
    if (!p) return;
    if (p.getPlayerState() === 1) {
      userPaused.current = true;
      p.pauseVideo();
    } else {
      userPaused.current = false;
      p.playVideo();
    }
  }, []);

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const p = player.current;
    if (!p || !dur) return;
    const r = e.currentTarget.getBoundingClientRect();
    p.seekTo(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * dur, true);
  };

  const fullscreen = () => {
    const el = box.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === " " || e.key === "k") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "m") toggleMute();
  };

  return (
    <div ref={box} className={`player ${className}`} data-started={started} data-always={controlsAlways} tabIndex={0} onKeyDown={onKey} role="group" aria-label={`Video player: ${title}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="player-poster" src={`https://i.ytimg.com/vi/${youtubeId}/maxresdefault.jpg`} alt="" loading="lazy" decoding="async" onError={(e) => ((e.currentTarget as HTMLImageElement).src = `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`)} />
      <div className="player-mount" ref={mount} />
      <button type="button" className="player-hit" onClick={togglePlay} aria-label={playing ? "Pause video" : "Play video"} />
      {!playing && started ? (
        <span className="player-paused" aria-hidden>
          <Play weight="fill" size={26} />
        </span>
      ) : null}
      {muted && started ? (
        <button type="button" className="player-nudge" onClick={toggleMute}>
          <SpeakerSlash weight="fill" size={15} />
          Playing without sound. Tap to listen
        </button>
      ) : null}
      <div className="player-bar">
        <button type="button" className="player-btn" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
          <IconSwap on={playing} onIcon={<Pause weight="fill" size={18} />} offIcon={<Play weight="fill" size={18} style={{ marginLeft: 2 }} />} />
        </button>
        <div className="player-progress" role="slider" aria-label="Seek" aria-valuemin={0} aria-valuemax={Math.round(dur)} aria-valuenow={Math.round(pos)} onClick={seek} tabIndex={-1}>
          <span style={{ transform: `scaleX(${dur ? Math.min(1, pos / dur) : 0})` }} />
        </div>
        <span className="player-time num">
          {fmt(pos)} / {fmt(dur)}
        </span>
        <button type="button" className="sound-pill" data-on={!muted} onClick={toggleMute} aria-pressed={!muted} aria-label={muted ? "Turn sound on" : "Turn sound off"}>
          <span className="sound-knob" aria-hidden>
            <IconSwap on={!muted} onIcon={<SpeakerHigh weight="fill" size={15} />} offIcon={<SpeakerSlash weight="fill" size={15} />} />
          </span>
          <span className="sound-label">{muted ? "Sound off" : "Sound on"}</span>
        </button>
        <button type="button" className="player-btn" onClick={fullscreen} aria-label="Full screen">
          <ArrowsOut weight="bold" size={18} />
        </button>
      </div>
    </div>
  );
}
