import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.JQUANTS_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ error: "APIキーが設定されていません" });
  }

  try {
    const res = await fetch(
      "https://api.jquants.com/v2/equities/earnings-calendar",
      {
        headers: { "x-api-key": apiKey },
      }
    );

    const data = await res.json();

    const sample = data.data
      ? data.data.slice(0, 5)
      : data;

    return NextResponse.json({ success: true, sample });
  } catch (error) {
    return NextResponse.json({ error: "API呼び出しに失敗しました" });
  }
}