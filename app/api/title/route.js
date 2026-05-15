export async function POST(request) {
  const { userMessage } = await request.json();

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "API key not configured" }, { status: 500 });
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: userMessage }] }],
          systemInstruction: {
            parts: [
              {
                text: "사용자의 하소연 메시지를 '대상 + 감정' 형태로 6글자 이내 초짧게 요약해. 예시: 알바 짜증나!, 상사 너무해!, 친구 서운해, 시험 불안해. 요약만 출력하고 다른 말은 하지 마.",
              },
            ],
          },
          generationConfig: { maxOutputTokens: 30, temperature: 0.5 },
        }),
      }
    );

    const data = await res.json();
    const title =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;

    return Response.json({ title });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
