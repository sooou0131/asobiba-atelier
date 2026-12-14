import { useCallback, useEffect, useRef, useState } from 'react';

type SoundKind = 'tap' | 'pop' | 'toggleOn' | 'toggleOff' | 'chime' | 'sticker';

export function useSoundEffects(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const ambientGainRef = useRef<GainNode | null>(null);
  const ambientNodesRef = useRef<AudioNode[]>([]);
  const [ambientPlaying, setAmbientPlaying] = useState(false);

  const ensureCtx = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') {
      void ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  }, []);

  const playSound = useCallback(
    (kind: SoundKind) => {
      if (!enabled) return;
      const ctx = ensureCtx();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (kind === 'tap') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.04);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (kind === 'pop' || kind === 'sticker') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(kind === 'sticker' ? 460 : 380, now);
        osc.frequency.exponentialRampToValueAtTime(kind === 'sticker' ? 880 : 620, now + 0.075);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (kind === 'toggleOn') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(680, now + 0.08);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.11);
      } else if (kind === 'toggleOff') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(560, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.08);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (kind === 'chime') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(880, now + 0.12);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.start(now);
        osc.stop(now + 0.56);
      }
    },
    [enabled, ensureCtx]
  );

  const stopAmbient = useCallback(() => {
    ambientNodesRef.current.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // ignore stopped audio nodes
      }
    });
    ambientNodesRef.current = [];
    ambientGainRef.current = null;
    setAmbientPlaying(false);
  }, []);

  const toggleAmbient = useCallback(() => {
    if (ambientPlaying) {
      stopAmbient();
      return;
    }
    const ctx = ensureCtx();
    if (!ctx) return;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 0.8);
    masterGain.connect(ctx.destination);
    ambientGainRef.current = masterGain;

    // Gentle lo-fi warm fifth harmonic pad + soft filtered breeze noise
    const freqs = [174.61, 261.63, 329.63]; // F3 - C4 - E4 soft studio chord
    const nodes: AudioNode[] = [masterGain];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      oscGain.gain.value = idx === 0 ? 0.35 : 0.16;
      osc.connect(oscGain);
      oscGain.connect(masterGain);
      osc.start();
      nodes.push(osc, oscGain);
    });

    // Soft rain / pink-like breeze buffer
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99 * b0 + white * 0.08;
      data[i] = b0 * 0.5;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.32;
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(masterGain);
    noise.start();
    nodes.push(noise, filter, noiseGain);

    ambientNodesRef.current = nodes;
    setAmbientPlaying(true);
  }, [ambientPlaying, ensureCtx, stopAmbient]);

  useEffect(() => {
    return () => {
      stopAmbient();
    };
  }, [stopAmbient]);

  return { playSound, ambientPlaying, toggleAmbient };
}
