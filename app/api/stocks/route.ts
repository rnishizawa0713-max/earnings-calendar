import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.JQUANTS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "API key not set" }, { status: 500 });
  }

  try {
    const past = new Date();
    past.setDate(past.getDate() - 91);
    const dateStr = `${past.getFullYear()}${String(past.getMonth() + 1).padStart(2, "0")}${String(past.getDate()).padStart(2, "0")}`;

    const res = await fetch(
      `https://api.jquants.com/v2/equities/master?date=${dateStr}`,
      { headers: { "x-api-key": apiKey } }
    );
    const json = await res.json();
    return NextResponse.json({ data: json.data || [] });
  } catch (e) {
    return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });
  }
}