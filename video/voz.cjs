// ElevenLabs TTS for the 4 voice parts. Key from env (loaded by the caller), never printed.
const fs = require("fs");
const KEY = process.env.ELEVENLABS_API_KEY;
const VOZ = process.argv[2] || "TX3LPaxmHKxFdv7VOQHJ"; // Liam (premade)
const OUT = process.argv[3];
const partes = [
  "Venezuela. The power goes out... again. Everyone asks the same question: when is it coming back? Where others see a blackout, he sees an opportunity. He shakes the 8-ball... and opens Bola 8.",
  "Most prediction markets are built for Wall Street. Bola 8 is built for everyday life in Venezuela, Colombia and Argentina, where people don't predict... they adivinan. Pick your country on the map. Open a local market, like: will the power come back in Maracaibo before ten p.m.? Then guess yes or no, in one tap. Why Solana? Local markets are tiny bets. Fees of a fraction of a cent and confirmation in about a second make a two-dollar guess worth it. And anyone can open their own market in a minute.",
  "Seven fifty-eight. The lights come back on. His guess was right.",
  "When the market resolves, winners claim in USDC. Bola 8: local markets for real life. Built on Solana.",
];
(async () => {
  let total = 0;
  const solo = (process.argv[4] || "1,2,3,4").split(",").map(Number);
  for (let i = 0; i < partes.length; i++) {
    if (!solo.includes(i + 1)) continue;
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOZ}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": KEY, "content-type": "application/json", accept: "audio/mpeg" },
      body: JSON.stringify({ text: partes[i], model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.45, similarity_boost: 0.75, style: 0.2, use_speaker_boost: true } }),
    });
    if (!r.ok) { console.error(`voz${i + 1} HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`); process.exit(1); }
    fs.writeFileSync(`${OUT}/voz${i + 1}.mp3`, Buffer.from(await r.arrayBuffer()));
    total += partes[i].length;
    console.log(`voz${i + 1}.mp3 ok (${partes[i].length} letras)`);
  }
  console.log("letras totales:", total);
})();
