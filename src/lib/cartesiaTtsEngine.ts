import type { EngineState, TTSEngine, TTSEngineCallbacks } from "./ttsEngine";

export interface CartesiaVoiceOption {
  id: string; // Cartesia voice UUID
  languageCode: string; // e.g. "es-ES"
  label: string;
  lang: "es" | "en";
  gender: "Female" | "Male";
}

/**
 * Curated set of Cartesia Sonic voices covering English and Spanish, picked
 * from the Voice Library (https://play.cartesia.ai/voices) for a mix of
 * regions and genders. IDs are stable Cartesia voice UUIDs, verified against
 * the live Voice Library API (GET /voices/{id}).
 */
export const CARTESIA_VOICE_OPTIONS: CartesiaVoiceOption[] = [
  { id: "db6b0ed5-d5d3-463d-ae85-518a07d3c2b4", languageCode: "en-US", label: "English (US) — Skylar", lang: "en", gender: "Female" },
  { id: "47c38ca4-5f35-497b-b1a3-415245fb35e1", languageCode: "en-US", label: "English (US) — Daniel", lang: "en", gender: "Male" },
  { id: "9626c31c-bec5-4cca-baa8-f8ba9e84c8bc", languageCode: "en-US", label: "English (US) — Jacqueline", lang: "en", gender: "Female" },
  { id: "62ae83ad-4f6a-430b-af41-a9bede9286ca", languageCode: "en-GB", label: "English (UK) — Gemma", lang: "en", gender: "Female" },
  { id: "ef191366-f52f-447a-a398-ed8c0f2943a1", languageCode: "en-GB", label: "English (UK) — Archie", lang: "en", gender: "Male" },
  { id: "35b2cfc1-e6fb-4d69-a598-c1780612be4a", languageCode: "es-ES", label: "Spanish (Spain) — Darío", lang: "es", gender: "Male" },
  { id: "ad38904c-0ce9-42b1-9159-5ad5352ef089", languageCode: "es-ES", label: "Spanish (Spain) — Celia", lang: "es", gender: "Female" },
  { id: "cbb6fdf0-30dd-49f6-af7d-bbb1185c1fa5", languageCode: "es-ES", label: "Spanish (Spain) — Rafael", lang: "es", gender: "Male" },
  { id: "de38f545-c574-44e8-9b54-a7d6fec1c6b1", languageCode: "es-ES", label: "Spanish (Spain) — Marta", lang: "es", gender: "Female" },
  { id: "3597a26f-80ef-4bd5-8101-9699bc764917", languageCode: "es-MX", label: "Spanish (Mexico) — Ximena", lang: "es", gender: "Female" },
  { id: "3c1c7da2-8f3f-4966-a76d-1f5e484865b5", languageCode: "es-PA", label: "Spanish (Panama) — Gonzalo", lang: "es", gender: "Male" },
];

/**
 * Narrates text using Cartesia's Sonic TTS via the `/api/tts/cartesia` route
 * (keeps the API key server-side). Each sentence is synthesized to an MP3
 * blob on demand, cached as an object URL, and played through an `<audio>`
 * element — the same request/response-per-sentence shape as GoogleTTSEngine.
 *
 * This is the "batch" integration (Cartesia's `/tts/bytes` endpoint). A
 * lower-latency streaming engine (Cartesia's WebSocket API, played back via
 * the Web Audio API) can be added later as a separate engine without
 * touching this one, since both only need to implement `TTSEngine`.
 */
export class CartesiaTTSEngine implements TTSEngine {
  private sentences: string[] = [];
  private currentIndex = 0;
  private rate = 1;
  private voice: CartesiaVoiceOption | null = null;
  private state: EngineState = "idle";
  private callbacks: TTSEngineCallbacks;
  private audio: HTMLAudioElement | null = null;
  private audioCache = new Map<string, string>();
  private prefetchedKeys = new Set<string>();
  private activeRequest: AbortController | null = null;
  private generation = 0;

  constructor(callbacks: TTSEngineCallbacks = {}) {
    this.callbacks = callbacks;
  }

  loadQueue(sentences: string[]) {
    this.stop();
    this.sentences = sentences;
    this.currentIndex = 0;
    this.clearCache();
    this.setState("idle");
  }

  setRate(rate: number) {
    this.rate = rate;
    if (this.audio) this.audio.playbackRate = rate;
  }

  setVoice(voice: CartesiaVoiceOption | null) {
    const changed = voice?.id !== this.voice?.id;
    this.voice = voice;
    if (changed) this.clearCache();
    if (changed && (this.state === "playing" || this.state === "loading")) {
      this.playIndex(this.currentIndex);
    }
  }

  play(startIndex = 0) {
    if (this.sentences.length === 0) return;
    this.currentIndex = Math.max(0, Math.min(startIndex, this.sentences.length - 1));
    this.playIndex(this.currentIndex);
  }

  pause() {
    if (this.state === "loading") {
      this.generation++;
      this.activeRequest?.abort();
      this.setState("paused");
      return;
    }
    if (this.state !== "playing") return;
    this.audio?.pause();
    this.setState("paused");
  }

  resume() {
    if (this.state !== "paused") return;
    if (!this.audio) {
      this.playIndex(this.currentIndex);
      return;
    }
    this.audio.play().catch((e) => this.callbacks.onError?.(String(e)));
    this.setState("playing");
  }

  stop() {
    this.generation++;
    this.activeRequest?.abort();
    this.activeRequest = null;
    if (this.audio) {
      this.audio.onended = null;
      this.audio.onerror = null;
      this.audio.pause();
      this.audio = null;
    }
    this.setState("idle");
  }

  next() {
    this.seekTo(this.currentIndex + 1);
  }

  previous() {
    this.seekTo(this.currentIndex - 1);
  }

  seekTo(index: number) {
    if (index >= this.sentences.length) {
      this.stop();
      this.setState("ended");
      return;
    }
    if (index < 0) return;

    const wasActive = this.state === "playing" || this.state === "paused" || this.state === "loading";
    this.currentIndex = index;
    if (wasActive) {
      this.playIndex(index);
    } else {
      this.callbacks.onSentenceStart?.(index);
    }
  }

  getCurrentIndex() {
    return this.currentIndex;
  }

  getState() {
    return this.state;
  }

  destroy() {
    this.stop();
    this.clearCache();
  }

  private setState(state: EngineState) {
    this.state = state;
    this.callbacks.onStateChange?.(state);
  }

  /** Object URLs stay alive until revoked, so every cache reset must release them. */
  private clearCache() {
    for (const url of this.audioCache.values()) URL.revokeObjectURL(url);
    this.audioCache.clear();
    this.prefetchedKeys.clear();
  }

  private async playIndex(index: number) {
    const text = this.sentences[index];
    if (text === undefined) {
      this.setState("ended");
      return;
    }
    if (!this.voice) {
      this.callbacks.onError?.("No Cartesia voice selected.");
      this.setState("error");
      return;
    }

    this.generation++;
    const myGeneration = this.generation;
    this.activeRequest?.abort();
    if (this.audio) {
      this.audio.onended = null;
      this.audio.onerror = null;
      this.audio.pause();
      this.audio = null;
    }

    this.currentIndex = index;
    this.setState("loading");

    this.prefetchSentence(this.sentences[index + 1]);
    this.prefetchSentence(this.sentences[index + 2]);

    try {
      const url = await this.getAudioForSentence(text);
      if (myGeneration !== this.generation) return; // superseded by a newer request

      const audio = new Audio(url);
      audio.playbackRate = this.rate;
      audio.onended = () => {
        if (myGeneration !== this.generation) return;
        this.callbacks.onSentenceEnd?.(index);
        const nextIndex = index + 1;
        if (nextIndex < this.sentences.length) {
          this.playIndex(nextIndex);
        } else {
          this.setState("ended");
        }
      };
      audio.onerror = () => {
        if (myGeneration !== this.generation) return;
        this.callbacks.onError?.("Audio playback failed.");
        this.setState("error");
      };

      this.audio = audio;
      this.callbacks.onSentenceStart?.(index);
      this.setState("playing");
      await audio.play();
    } catch (err) {
      if (myGeneration !== this.generation) return;
      if (err instanceof DOMException && err.name === "AbortError") return;
      this.callbacks.onError?.(err instanceof Error ? err.message : "Cartesia TTS request failed.");
      this.setState("error");
    }
  }

  private async getAudioForSentence(text: string): Promise<string> {
    const voice = this.voice!;
    const cacheKey = `${voice.id}::${text}`;
    const cached = this.audioCache.get(cacheKey);
    if (cached) return cached;

    const controller = new AbortController();
    this.activeRequest = controller;

    const res = await fetch("/api/tts/cartesia", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voiceId: voice.id, languageCode: voice.languageCode }),
      signal: controller.signal,
    });

    if (!res.ok) {
      let message = "Cartesia TTS request failed.";
      try {
        const data = await res.json();
        message = data.error ?? message;
      } catch {
        // Non-JSON error body; keep the generic message.
      }
      throw new Error(message);
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    this.audioCache.set(cacheKey, url);
    return url;
  }

  /**
   * Fetches and caches an upcoming sentence's audio in the background while
   * an earlier one is still playing, so by the time it's needed there's
   * little to no network latency before it can start.
   */
  private prefetchSentence(text: string | undefined) {
    const voice = this.voice;
    if (!text || !voice) return;

    const cacheKey = `${voice.id}::${text}`;
    if (this.audioCache.has(cacheKey) || this.prefetchedKeys.has(cacheKey)) return;
    this.prefetchedKeys.add(cacheKey);

    fetch("/api/tts/cartesia", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voiceId: voice.id, languageCode: voice.languageCode }),
    })
      .then(async (res) => {
        if (res.ok) {
          const blob = await res.blob();
          this.audioCache.set(cacheKey, URL.createObjectURL(blob));
        }
      })
      .catch(() => {
        // Best-effort — if this fails, playIndex() will just fetch it normally when it's needed.
      });
  }
}
