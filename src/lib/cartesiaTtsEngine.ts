import type { EngineState, TTSEngine, TTSEngineCallbacks } from "./ttsEngine";

export interface CartesiaVoiceOption {
  /**
   * Unique option key (`${id}:${languageCode}`). Some Cartesia voices are
   * bilingual and appear twice in this list under the same `id` but a
   * different `languageCode` (e.g. Daniel as both English and Spanish) — use
   * `key`, not `id`, wherever an option needs to be looked up or cached,
   * since `id` alone isn't unique across languages.
   */
  key: string;
  id: string; // Cartesia voice UUID
  languageCode: string; // e.g. "es-ES"
  label: string;
  lang: "es" | "en";
  gender: "Female" | "Male";
  style: string; // Voice Library tagline, e.g. "Friendly Guide"
}

function voice(id: string, languageCode: string, rest: Omit<CartesiaVoiceOption, "key" | "id" | "languageCode">): CartesiaVoiceOption {
  return { key: `${id}:${languageCode}`, id, languageCode, ...rest };
}

/**
 * Curated set of Cartesia Sonic voices covering English and Spanish across a
 * range of regional accents, picked from the Voice Library
 * (https://play.cartesia.ai/voices). IDs, names, genders and taglines are
 * stable Cartesia voice UUIDs/metadata, verified against the live Voice
 * Library API (GET /voices?language=en|es and GET /voices/{id}).
 */
export const CARTESIA_VOICE_OPTIONS: CartesiaVoiceOption[] = [
  // English
  voice("db6b0ed5-d5d3-463d-ae85-518a07d3c2b4", "en-US", { label: "English (US) — Skylar", lang: "en", gender: "Female", style: "Friendly Guide" }),
  voice("47c38ca4-5f35-497b-b1a3-415245fb35e1", "en-US", { label: "English (US) — Daniel", lang: "en", gender: "Male", style: "Modern Assistant" }),
  voice("9626c31c-bec5-4cca-baa8-f8ba9e84c8bc", "en-US", { label: "English (US) — Jacqueline", lang: "en", gender: "Female", style: "Reassuring Agent" }),
  voice("dbfa416f-d5c3-4006-854b-235ef6bdf4fd", "en-US", { label: "English (US) — Damon", lang: "en", gender: "Male", style: "Commanding Narrator" }),
  voice("9fb269e7-70fe-4cbe-aa3f-28bdb67e3e84", "en-US", { label: "English (US) — Steve", lang: "en", gender: "Male", style: "Baritone" }),
  voice("ed82c17b-4704-4d34-be43-5d19065acdf1", "en-US", { label: "English (US) — Carl", lang: "en", gender: "Male", style: "Steady Storyteller" }),
  voice("b134c304-d095-4d2b-a77a-914f5e8e84e7", "en-US", { label: "English (US) — Sterling", lang: "en", gender: "Male", style: "Monarch" }),
  voice("f688c0a6-dddd-48ba-8246-c099d494a162", "en-US", { label: "English (US) — Romeo", lang: "en", gender: "Male", style: "Calm Narrator" }),
  voice("4c2dcd38-5608-45ca-8f11-51c88208d01c", "en-US", { label: "English (US) — Orin", lang: "en", gender: "Male", style: "Velvet Gentleman" }),
  voice("62ae83ad-4f6a-430b-af41-a9bede9286ca", "en-GB", { label: "English (UK) — Gemma", lang: "en", gender: "Female", style: "Decisive Agent" }),
  voice("ef191366-f52f-447a-a398-ed8c0f2943a1", "en-GB", { label: "English (UK) — Archie", lang: "en", gender: "Male", style: "Approachable Mate" }),
  voice("2a12b36c-7f9b-4c3a-9f7a-72731b15323a", "en-AU", { label: "English (Australia) — Ella", lang: "en", gender: "Female", style: "Caring Scout" }),
  voice("12e85709-099c-480a-ba3e-875c41a9611a", "en-AU", { label: "English (Australia) — Arlo", lang: "en", gender: "Male", style: "Service Specialist" }),
  voice("6c756032-11c3-4be8-a120-74f9673fb700", "en-CA", { label: "English (Canada) — Harlow", lang: "en", gender: "Female", style: "Warm Support" }),
  voice("3945925b-9143-4b7d-9ab5-cc4878001106", "en-CA", { label: "English (Canada) — Max", lang: "en", gender: "Male", style: "Conversational Support" }),
  voice("d79d2b77-9192-4e10-9407-5d43ca034803", "en-IE", { label: "English (Ireland) — Siobhan", lang: "en", gender: "Female", style: "Warm Welcomer" }),
  voice("1ec736fa-db96-4eea-9299-235ce2cb7a0e", "en-IE", { label: "English (Ireland) — Conor", lang: "en", gender: "Male", style: "Decisive Agent" }),
  voice("07bc462a-c644-49f1-baf7-82d5599131be", "en-IN", { label: "English (India) — Sindhu", lang: "en", gender: "Female", style: "Conversational Partner" }),
  voice("4877b818-c7fe-4c89-b1cf-eadf8e23da72", "en-IN", { label: "English (India) — Rohan", lang: "en", gender: "Male", style: "Steady Communicator" }),
  voice("33d406dd-ff6f-4be7-a7f5-8b1ba183b3e4", "en-ZA", { label: "English (South Africa) — Nandi", lang: "en", gender: "Female", style: "Poised Concierge" }),
  voice("aa2cafe9-97ba-4052-ac3c-875000f95212", "en-ZA", { label: "English (South Africa) — Zander", lang: "en", gender: "Male", style: "Composed Advisor" }),
  voice("24894159-1d4e-4b7c-80ca-4ae37dce9400", "en-NZ", { label: "English (New Zealand) — Tamsin", lang: "en", gender: "Female", style: "Engaging Narrator" }),
  voice("db408a93-859c-4a0a-b6a2-220c074cc90d", "en-NZ", { label: "English (New Zealand) — Hana", lang: "en", gender: "Female", style: "Easygoing Support" }),
  voice("efddb3d2-4464-45e0-9f8a-fcd5fd4fc54f", "en-SG", { label: "English (Singapore) — Nadia", lang: "en", gender: "Female", style: "Singaporean Female" }),
  voice("2bc8e99c-bf1c-4977-93ff-151d7383921c", "en-SG", { label: "English (Singapore) — Darren", lang: "en", gender: "Male", style: "Methodical Advisor" }),

  // Spanish
  voice("35b2cfc1-e6fb-4d69-a598-c1780612be4a", "es-ES", { label: "Spanish (Spain) — Darío", lang: "es", gender: "Male", style: "Steady Operator" }),
  voice("ad38904c-0ce9-42b1-9159-5ad5352ef089", "es-ES", { label: "Spanish (Spain) — Celia", lang: "es", gender: "Female", style: "Practical Analyst" }),
  voice("cbb6fdf0-30dd-49f6-af7d-bbb1185c1fa5", "es-ES", { label: "Spanish (Spain) — Rafael", lang: "es", gender: "Male", style: "Poised Advisor" }),
  voice("de38f545-c574-44e8-9b54-a7d6fec1c6b1", "es-ES", { label: "Spanish (Spain) — Marta", lang: "es", gender: "Female", style: "Friendly Guide" }),
  voice("3597a26f-80ef-4bd5-8101-9699bc764917", "es-MX", { label: "Spanish (Mexico) — Ximena", lang: "es", gender: "Female", style: "Calm Navigator" }),
  voice("2fc4f1ec-bfd0-46f1-8e6d-d4279eaaf838", "es-MX", { label: "Spanish (Mexico) — Mateo", lang: "es", gender: "Male", style: "Friendly Host" }),
  voice("06cce9d4-865f-4ebc-ae1d-c72b0ab7f646", "es-AR", { label: "Spanish (Argentina) — Felipe", lang: "es", gender: "Male", style: "Service Narrator" }),
  voice("c3692dc1-cf56-4d99-b0d8-5558e8172d84", "es-AR", { label: "Spanish (Argentina) — Micaela", lang: "es", gender: "Female", style: "Inviting Operator" }),
  voice("7c1ecd2d-1c83-4d5d-a25c-b3820a274a2e", "es-CO", { label: "Spanish (Colombia) — Jerónimo", lang: "es", gender: "Male", style: "Empathetic Advisor" }),
  voice("ae823354-f9be-4aef-8543-f569644136b4", "es-CO", { label: "Spanish (Colombia) — Mariana", lang: "es", gender: "Female", style: "Nurturing Guide" }),
  voice("47c38ca4-5f35-497b-b1a3-415245fb35e1", "es-US", { label: "Spanish (US) — Daniel", lang: "es", gender: "Male", style: "Modern Assistant" }),
  voice("9626c31c-bec5-4cca-baa8-f8ba9e84c8bc", "es-US", { label: "Spanish (US) — Jacqueline", lang: "es", gender: "Female", style: "Reassuring Agent" }),
  voice("fcb78168-69b3-4e31-806f-8ac9d013c163", "es-DO", { label: "Spanish (Dominican Rep.) — Danilo", lang: "es", gender: "Male", style: "Frontline Resolver" }),
  voice("9c667b0b-a7e6-4ccf-a19d-06b426b769b9", "es-DO", { label: "Spanish (Dominican Rep.) — Claribel", lang: "es", gender: "Female", style: "Resourceful Attendant" }),
  voice("36a95f53-dd41-42fd-9223-15d44aa283bb", "es-CL", { label: "Spanish (Chile) — Ignacio", lang: "es", gender: "Male", style: "Service Line" }),
  voice("f3bed8b9-936b-423e-984d-dbd22b551aaf", "es-CL", { label: "Spanish (Chile) — Javiera", lang: "es", gender: "Female", style: "Clinic Guide" }),
  voice("3c1c7da2-8f3f-4966-a76d-1f5e484865b5", "es-PA", { label: "Spanish (Panama) — Gonzalo", lang: "es", gender: "Male", style: "Responsive Attendant" }),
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
    const changed = voice?.key !== this.voice?.key;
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
    const cacheKey = `${voice.key}::${text}`;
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

    const cacheKey = `${voice.key}::${text}`;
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
