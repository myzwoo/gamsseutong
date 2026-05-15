export async function POST(request) {
  const { messages, systemPrompt } = await request.json();

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "API key not configured" }, { status: 500 });
  }

  try {
    const contents = messages.map((m) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content }],
    }));

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents,
          systemInstruction: { parts: [{ text: systemPrompt }] },
          generationConfig: { maxOutputTokens: 512, temperature: 0.9 },
        }),
      }
    );

    const data = await res.json();

    if (data?.error) {
      return Response.json({ error: data.error.message }, { status: 400 });
    }

    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "앗, 잠깐 오류가 났어! 다시 말해줄래?";

    return Response.json({ text });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
