import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_CHARS = 5000;
const CARTESIA_VERSION = "2026-08-14";

/** Lets the client check whether Cartesia TTS is available without making a synth request. */
export async function GET() {
  return NextResponse.json({ configured: Boolean(process.env.CARTESIA_API_KEY) });
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.CARTESIA_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Cartesia TTS isn't configured on this server. Set the CARTESIA_API_KEY environment variable, or switch to another narration engine.",
      },
      { status: 501 }
    );
  }

  let body: { text?: string; voiceId?: string; languageCode?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const text = (body.text ?? "").trim();
  const voiceId = body.voiceId ?? "";
  const languageCode = body.languageCode ?? "";

  if (!text) {
    return NextResponse.json({ error: "No text provided." }, { status: 400 });
  }
  if (!voiceId) {
    return NextResponse.json({ error: "No voice selected." }, { status: 400 });
  }
  if (text.length > MAX_CHARS) {
    return NextResponse.json(
      { error: "This sentence is too long for Cartesia TTS. Try shortening it." },
      { status: 413 }
    );
  }

  // Cartesia's `language` field takes a base code ("es") or a full locale
  // ("es-ES"), but not both `language` and `locale` at once — the voice's own
  // native accent already encodes the region, so a base code is enough here.
  const language = languageCode.split("-")[0] || "en";

  try {
    const res = await fetch("https://api.cartesia.ai/tts/bytes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "Cartesia-Version": CARTESIA_VERSION,
      },
      body: JSON.stringify({
        model_id: "sonic-3.6",
        transcript: text,
        voice: { id: voiceId },
        language,
        output_format: { container: "mp3", sample_rate: 44100, bit_rate: 128000 },
      }),
    });

    if (!res.ok) {
      let message = "Cartesia TTS request failed.";
      try {
        const data = await res.json();
        message = data?.message ?? message;
      } catch {
        // Non-JSON error body; keep the generic message.
      }
      console.error("Cartesia TTS error", res.status, message);
      return NextResponse.json({ error: message }, { status: res.status === 429 ? 429 : 502 });
    }

    const audioBuffer = await res.arrayBuffer();
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: { "Content-Type": "audio/mpeg" },
    });
  } catch (err) {
    console.error("tts/cartesia error", err);
    return NextResponse.json(
      { error: "Couldn't reach Cartesia TTS. Please check your connection and try again." },
      { status: 502 }
    );
  }
}
