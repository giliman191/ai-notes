import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Neautentificat." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corp invalid." }, { status: 400 });
  }

  const prompt =
    typeof (body as { prompt?: unknown })?.prompt === "string"
      ? ((body as { prompt: string }).prompt).trim()
      : "";

  if (prompt.length < 1) {
    return NextResponse.json(
      { error: "Promptul nu poate fi gol." },
      { status: 400 }
    );
  }
  if (prompt.length > 2000) {
    return NextResponse.json(
      { error: "Promptul este prea lung (maxim 2000 caractere)." },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY nu este configurat pe server." },
      { status: 500 }
    );
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  let responseText = "";
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      responseText = result.response.text();
      if (responseText) break;
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : "";
      const isTransient = /\b(503|502|504|overloaded|UNAVAILABLE)\b/i.test(message);
      if (!isTransient) break;
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }

  if (!responseText) {
    const message =
      lastError instanceof Error ? lastError.message : "Eroare necunoscută.";
    return NextResponse.json(
      { error: `Gemini a returnat eroare: ${message}` },
      { status: 500 }
    );
  }

  const { data: inserted, error: insertError } = await supabase
    .from("notes")
    .insert({
      user_id: user.id,
      prompt,
      response: responseText,
    })
    .select("id, prompt, response, created_at")
    .single();

  if (insertError || !inserted) {
    return NextResponse.json(
      { error: "Nu s-a putut salva notița în baza de date." },
      { status: 500 }
    );
  }

  return NextResponse.json(inserted);
}
