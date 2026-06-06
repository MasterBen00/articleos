"use client";

import { useEffect, useRef, useState } from "react";
import { chunkForSpeech } from "@/lib/reader/speech";
import { Button } from "@/components/ui/button";

type Status = "idle" | "playing" | "paused";

export function ListenButton({ text }: { text: string }) {
  const [supported, setSupported] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [rate, setRate] = useState(1);
  const chunksRef = useRef<string[]>([]);
  const indexRef = useRef(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only capability check on mount
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function speakFrom(index: number) {
    const chunks = chunksRef.current;
    if (index >= chunks.length) {
      setStatus("idle");
      indexRef.current = 0;
      return;
    }
    indexRef.current = index;
    const utter = new SpeechSynthesisUtterance(chunks[index]);
    utter.rate = rate;
    utter.onend = () => {
      // onend also fires on cancel; only advance while still playing.
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) return;
      speakFrom(index + 1);
    };
    window.speechSynthesis.speak(utter);
  }

  function start() {
    window.speechSynthesis.cancel();
    chunksRef.current = chunkForSpeech(text);
    if (chunksRef.current.length === 0) return;
    setStatus("playing");
    speakFrom(0);
  }

  function toggle() {
    const synth = window.speechSynthesis;
    if (status === "idle") {
      start();
    } else if (status === "playing") {
      synth.pause();
      setStatus("paused");
    } else {
      synth.resume();
      setStatus("playing");
    }
  }

  function stop() {
    window.speechSynthesis.cancel();
    indexRef.current = 0;
    setStatus("idle");
  }

  if (!supported || !text.trim()) return null;

  return (
    <div className="flex items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={toggle}>
        {status === "idle" ? "▶ Listen" : status === "playing" ? "⏸ Pause" : "▶ Resume"}
      </Button>
      {status !== "idle" && (
        <Button type="button" variant="ghost" size="sm" onClick={stop}>
          ⏹ Stop
        </Button>
      )}
      <select
        aria-label="Playback speed"
        value={String(rate)}
        onChange={(e) => {
          const next = Number(e.target.value);
          setRate(next);
          // Apply immediately by restarting from the current chunk.
          if (status !== "idle") {
            window.speechSynthesis.cancel();
            setStatus("playing");
            // speakFrom reads the latest `rate` via closure on next tick.
            setTimeout(() => speakFrom(indexRef.current), 0);
          }
        }}
        className="rounded-md border bg-background px-1.5 py-1 text-xs"
      >
        <option value="0.75">0.75×</option>
        <option value="1">1×</option>
        <option value="1.25">1.25×</option>
        <option value="1.5">1.5×</option>
        <option value="2">2×</option>
      </select>
    </div>
  );
}
