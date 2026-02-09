import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.JQUANTS_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ error: "APIキーが設定されていません" }, { status: 500 });
  }

  try {
    let allData: any[] = [];
    let url = "https://api.jquants.com/v2/equities/earnings-calendar";

    // ページネーション対応：全データを取得
    while (url) {
      const res = await fetch(url, {
        headers: { "x-api-key": apiKey },
      });
      const json = await res.json();

      if (json.data) {
        allData = allData.concat(json.data);
      }

      // 次のページがあれば続ける
      if (json.pagination_key) {
        url = `https://api.jquants.com/v2/equities/earnings-calendar?pagination_key=${json.pagination_key}`;
      } else {
        url = "";
      }
    }

    return NextResponse.json({ data: allData });
  } catch (error) {
    return NextResponse.json({ error: "API呼び出しに失敗しました" }, { status: 500 });
  }
}