"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FileText,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { useMediaUrl } from "@/lib/use-media-url";
import type { Book } from "@/types/library";

interface AudiobookPlayerProps {
  book: Book;
}

function formatAudioTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function UploadedAudioConsole({
  book,
  uploadedAudioUrl,
}: {
  book: Book;
  uploadedAudioUrl: string;
}) {
  const audio = book.audiobook!;
  const audioRef = useRef<HTMLAudioElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(audio.audioDurationSec || 1);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(true);

  useEffect(() => {
    const el = audioRef.current;
    return () => {
      if (el) {
        el.pause();
      }
    };
  }, []);

  const handleTogglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      try {
        el.playbackRate = speed;
        await el.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const handleSeek = (val: number) => {
    const el = audioRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(duration, val));
    el.currentTime = clamped;
    setElapsed(clamped);
  };

  const handleSpeedChange = (nextSpeed: number) => {
    setSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  const handleMuteToggle = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (audioRef.current) {
      audioRef.current.muted = nextMuted;
    }
  };

  const progressPct =
    duration > 0 ? Math.min(100, Math.round((elapsed / duration) * 100)) : 0;

  return (
    <div className="rounded-3xl bg-white border border-[#D7E6DC] shadow-sm overflow-hidden">
      <audio
        ref={audioRef}
        src={uploadedAudioUrl}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) {
            setDuration(d);
          }
        }}
        onTimeUpdate={(e) => {
          setElapsed(e.currentTarget.currentTime);
        }}
        onEnded={() => setIsPlaying(false)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 sm:p-8 bg-[#EDF6EF]/55 border-b lg:border-b-0 lg:border-r border-[#D7E6DC] space-y-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <div className="w-32 shrink-0">
              <BookCover book={book} size="sm" />
            </div>
            <div className="text-center sm:text-left space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold">
                  <Headphones className="w-3.5 h-3.5" />
                  Audiobook Aktif
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white border border-[#D7E6DC] text-[#6B5850] text-[11px] font-semibold">
                  Audio Diunggah: {audio.audioFileName || "Berkas Audio"}
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#4A3C36] leading-snug">
                {book.title}
              </h2>
              <p className="text-xs text-[#6B5850]">
                Narator: <strong>{audio.narrator}</strong> • Durasi{" "}
                {formatAudioTime(duration)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <input
              type="range"
              min={0}
              max={Math.max(1, Math.floor(duration))}
              value={Math.floor(elapsed)}
              onChange={(e) => handleSeek(Number(e.target.value))}
              className="w-full accent-[#6B5850] cursor-pointer"
              aria-label="Posisi pemutaran audiobook"
            />
            <div className="flex items-center justify-between text-xs font-mono-code text-[#88766E]">
              <span>{formatAudioTime(elapsed)}</span>
              <span>{progressPct}%</span>
              <span>{formatAudioTime(duration)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSeek(elapsed - 15)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-[#D7E6DC] bg-white text-xs font-bold text-[#6B5850] hover:bg-[#AEDDBB]/40 transition cursor-pointer"
                aria-label="Mundur 15 detik"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                15d
              </button>

              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition cursor-pointer shadow-xs"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 text-[#AEDDBB]" />
                    Jeda
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 text-[#AEDDBB]" />
                    Putar Audio
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSeek(elapsed + 15)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-[#D7E6DC] bg-white text-xs font-bold text-[#6B5850] hover:bg-[#AEDDBB]/40 transition cursor-pointer"
                aria-label="Maju 15 detik"
              >
                15d
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-full border border-[#D7E6DC] bg-white p-0.5">
                {[0.85, 1, 1.25, 1.5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSpeedChange(s)}
                    className={`px-2.5 py-1 rounded-full text-xs font-mono-code font-bold cursor-pointer transition ${
                      speed === s
                        ? "bg-[#AEDDBB] text-[#234730]"
                        : "text-[#6B5850]"
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleMuteToggle}
                className="p-2.5 rounded-full border border-[#D7E6DC] bg-white text-[#6B5850] hover:bg-[#AEDDBB]/40 transition cursor-pointer"
                aria-label={muted ? "Aktifkan suara" : "Bisukan suara"}
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 text-[#A64438]" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 p-6 sm:p-7 space-y-4 bg-white">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#88766E]">
              Catatan & Teks Narasi
            </h3>
            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#234730] hover:underline cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              {showTranscript ? "Sembunyikan" : "Tampilkan"}
            </button>
          </div>

          {showTranscript && (
            <div className="rounded-2xl bg-[#F7FBF8] border border-[#D7E6DC] p-4 space-y-2 max-h-72 overflow-y-auto">
              <p className="text-xs font-bold text-[#4A3C36]">
                {audio.tracks[0]?.title || book.title}
              </p>
              <p className="text-xs sm:text-sm text-[#4A3C36] leading-relaxed">
                {audio.tracks[0]?.transcript || book.synopsis}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AudiobookPlayer({ book }: AudiobookPlayerProps) {
  const audio = book.audiobook;
  const uploadedAudioUrl = useMediaUrl(audio?.audioSrc);
  const tracks = useMemo(() => audio?.tracks ?? [], [audio?.tracks]);

  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(true);

  const currentTrack = tracks[trackIndex];
  const duration = currentTrack?.durationSec || 180;

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech cancel quirks
      }
    }
  }, []);

  const speakTrack = useCallback(
    (idx: number, rate: number, isMuted: boolean) => {
      stopSpeech();
      if (isMuted || typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      const tr = tracks[idx];
      if (!tr) return;
      try {
        const utterance = new SpeechSynthesisUtterance(
          `${tr.title}. ${tr.transcript}`
        );
        utterance.lang = "id-ID";
        utterance.rate = rate;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Timer still runs smoothly if TTS is unavailable
      }
    },
    [tracks, stopSpeech]
  );

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  useEffect(() => {
    if (uploadedAudioUrl || !isPlaying || !currentTrack) return;
    const interval = window.setInterval(() => {
      setElapsed((prev) => {
        const next = prev + speed;
        if (next >= duration) {
          if (trackIndex < tracks.length - 1) {
            const nextIdx = trackIndex + 1;
            setTrackIndex(nextIdx);
            speakTrack(nextIdx, speed, muted);
            return 0;
          }
          setIsPlaying(false);
          stopSpeech();
          return duration;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [
    uploadedAudioUrl,
    isPlaying,
    currentTrack,
    duration,
    speed,
    trackIndex,
    tracks.length,
    muted,
    speakTrack,
    stopSpeech,
  ]);

  if (!book.hasAudiobook || !audio) {
    return (
      <div className="rounded-3xl bg-white border border-[#D7E6DC] p-10 text-center space-y-2">
        <Headphones className="w-8 h-8 mx-auto text-[#88766E]" />
        <p className="font-display text-xl font-bold text-[#4A3C36]">
          Buku ini belum memiliki versi Audiobook
        </p>
        <p className="text-sm text-[#88766E]">
          Silakan gunakan mode Baca PDF di atas.
        </p>
      </div>
    );
  }

  if (uploadedAudioUrl) {
    return <UploadedAudioConsole book={book} uploadedAudioUrl={uploadedAudioUrl} />;
  }

  if (tracks.length === 0) {
    return (
      <div className="rounded-3xl bg-white border border-[#D7E6DC] p-10 text-center space-y-2">
        <Headphones className="w-8 h-8 mx-auto text-[#88766E]" />
        <p className="font-display text-xl font-bold text-[#4A3C36]">
          Berkas audio belum tersedia
        </p>
      </div>
    );
  }

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopSpeech();
    } else {
      if (elapsed >= duration) setElapsed(0);
      setIsPlaying(true);
      speakTrack(trackIndex, speed, muted);
    }
  };

  const handleSelectTrack = (idx: number) => {
    setTrackIndex(idx);
    setElapsed(0);
    if (isPlaying) {
      speakTrack(idx, speed, muted);
    } else {
      stopSpeech();
    }
  };

  const handleSpeedChange = (nextSpeed: number) => {
    setSpeed(nextSpeed);
    if (isPlaying) {
      speakTrack(trackIndex, nextSpeed, muted);
    }
  };

  const handleMuteToggle = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (nextMuted) {
      stopSpeech();
    } else if (isPlaying) {
      speakTrack(trackIndex, speed, false);
    }
  };

  const progressPct = Math.min(100, Math.round((elapsed / duration) * 100));

  return (
    <div className="rounded-3xl bg-white border border-[#D7E6DC] shadow-sm overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 sm:p-8 bg-[#EDF6EF]/55 border-b lg:border-b-0 lg:border-r border-[#D7E6DC] space-y-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <div className="w-32 shrink-0">
              <BookCover book={book} size="sm" />
            </div>
            <div className="text-center sm:text-left space-y-1.5 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold">
                <Headphones className="w-3.5 h-3.5" />
                Audiobook Aktif
              </span>
              <h2 className="font-display text-2xl font-bold text-[#4A3C36] leading-snug">
                {book.title}
              </h2>
              <p className="text-xs text-[#6B5850]">
                Narator: <strong>{audio.narrator}</strong> • Total Durasi{" "}
                {audio.durationLabel}
              </p>
              <p className="text-sm font-semibold text-[#234730] pt-1">
                {currentTrack.title}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <input
              type="range"
              min={0}
              max={duration}
              value={Math.floor(elapsed)}
              onChange={(e) => setElapsed(Number(e.target.value))}
              className="w-full accent-[#6B5850] cursor-pointer"
              aria-label="Posisi pemutaran audiobook"
            />
            <div className="flex items-center justify-between text-xs font-mono-code text-[#88766E]">
              <span>{formatAudioTime(elapsed)}</span>
              <span>{progressPct}%</span>
              <span>{formatAudioTime(duration)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={trackIndex === 0}
                onClick={() => handleSelectTrack(Math.max(0, trackIndex - 1))}
                className="p-2.5 rounded-full border border-[#D7E6DC] bg-white text-[#6B5850] disabled:opacity-40 hover:bg-[#AEDDBB]/50 transition cursor-pointer disabled:cursor-not-allowed"
                aria-label="Bab sebelumnya"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#6B5850] text-[#F7FBF8] text-sm font-bold hover:bg-[#4A3C36] transition cursor-pointer shadow-xs"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 text-[#AEDDBB]" />
                    Jeda
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 text-[#AEDDBB]" />
                    Putar Audio
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={trackIndex >= tracks.length - 1}
                onClick={() =>
                  handleSelectTrack(Math.min(tracks.length - 1, trackIndex + 1))
                }
                className="p-2.5 rounded-full border border-[#D7E6DC] bg-white text-[#6B5850] disabled:opacity-40 hover:bg-[#AEDDBB]/50 transition cursor-pointer disabled:cursor-not-allowed"
                aria-label="Bab berikutnya"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-full border border-[#D7E6DC] bg-white p-0.5">
                {[0.85, 1, 1.25, 1.5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSpeedChange(s)}
                    className={`px-2.5 py-1 rounded-full text-xs font-mono-code font-bold cursor-pointer transition ${
                      speed === s
                        ? "bg-[#AEDDBB] text-[#234730]"
                        : "text-[#6B5850]"
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleMuteToggle}
                className="p-2.5 rounded-full border border-[#D7E6DC] bg-white text-[#6B5850] hover:bg-[#AEDDBB]/40 transition cursor-pointer"
                aria-label={muted ? "Aktifkan suara" : "Bisukan suara"}
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 text-[#A64438]" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 p-6 sm:p-7 space-y-5 bg-white">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#88766E]">
                Daftar Bab Audio ({tracks.length})
              </h3>
              <button
                type="button"
                onClick={() => setShowTranscript((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#234730] hover:underline cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                {showTranscript ? "Sembunyikan Teks" : "Lihat Teks Narasi"}
              </button>
            </div>

            <div className="space-y-2">
              {tracks.map((tr, idx) => {
                const active = idx === trackIndex;
                return (
                  <button
                    key={tr.title}
                    type="button"
                    onClick={() => handleSelectTrack(idx)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 transition cursor-pointer ${
                      active
                        ? "bg-[#AEDDBB]/55 border-[#84BE96] text-[#234730]"
                        : "bg-[#F7FBF8] border-[#D7E6DC] text-[#6B5850] hover:bg-[#EDF6EF]"
                    }`}
                  >
                    <span className="text-xs font-bold truncate">
                      {idx + 1}. {tr.title}
                    </span>
                    <span className="font-mono-code text-[11px] shrink-0">
                      {formatAudioTime(tr.durationSec)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {showTranscript && (
            <div className="rounded-2xl bg-[#F7FBF8] border border-[#D7E6DC] p-4 space-y-1.5 max-h-56 overflow-y-auto">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#88766E]">
                Teks Narasi • {currentTrack.title}
              </p>
              <p className="text-xs sm:text-sm text-[#4A3C36] leading-relaxed">
                {currentTrack.transcript}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
