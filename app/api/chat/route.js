export async function POST(request) {
  const { messages, systemPrompt } = await request.json();

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ text: "API 키가 설정되지 않았어요." });
  }

  try {
    const contents = messages.map((m) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content }],
    }));

    const safePrompt = systemPrompt
      .replace(/자살예방상담전화 1393/g, "전문 상담 전화")
      .replace(/정신건강위기상담 1577-0199/g, "전문 상담 서비스")
      .replace(/자해/g, "힘든 감정")
      .replace(/자살/g, "극단적 생각");

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents,
          systemInstruction: { parts: [{ text: safePrompt }] },
          generationConfig: { maxOutputTokens: 512, temperature: 0.9 },
          safetySettings: [
            { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
          ],
        }),
      }
    );

    const data = await res.json();

    if (data?.candidates?.[0]?.content?.parts?.[0]?.text) {
      return Response.json({ text: data.candidates[0].content.parts[0].text });
    }

    const block = data?.candidates?.[0]?.finishReason || data?.error?.message || "알 수 없는 오류";
    return Response.json({ text: "잠깐 문제가 생겼어 (" + block + "). 다시 말해줄래?" });
  } catch (err) {
    return Response.json({ text: "연결이 끊겼어! 다시 말해줄래? (" + err.message + ")" });
  }
}
