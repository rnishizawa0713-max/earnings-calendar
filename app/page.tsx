"use client";

import { useEffect, useState } from "react";

type Stock = {
  Date: string;
  Code: string;
  CoName: string;
  SectorNm: string;
  FQ: string;
  Section: string;
};

function getDaysLeft(dateStr: string): number {
  if (!dateStr) return -1;
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  if (dateStr === todayStr) return 0;
  const [ty, tm, td] = todayStr.split("-").map(Number);
  const [dy, dm, dd] = dateStr.split("-").map(Number);
  const todayDate = new Date(ty, tm - 1, td);
  const targetDate = new Date(dy, dm - 1, dd);
  const diff = targetDate.getTime() - todayDate.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function getBadgeColor(daysLeft: number) {
  if (daysLeft <= 0) return "bg-red-500";
  if (daysLeft <= 7) return "bg-orange-500";
  return "bg-green-500";
}

function getBadgeLabel(daysLeft: number) {
  if (daysLeft < 0) return "未定";
  if (daysLeft === 0) return "本日";
  return `あと${daysLeft}日`;
}

export default function Home() {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/earnings")
      .then((res) => res.json())
      .then((json) => {
        if (json.data) {
          // 日付が空でないものを日付順にソート
          const sorted = json.data
            .filter((s: Stock) => s.Date !== "")
            .sort((a: Stock, b: Stock) => a.Date.localeCompare(b.Date));
          setStocks(sorted);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);


  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
        <p className="text-gray-400">データを読み込み中...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6">
      <h1 className="text-2xl font-bold">📊 決算カレンダー</h1>
      <p className="text-gray-400 text-sm mb-6">{stocks.length}銘柄の決算予定</p>

      <div className="flex gap-3 mb-6">
        <div className="flex-1 bg-red-500 rounded-2xl p-4">
          <div className="text-3xl font-bold">{stocks.length}</div>
          <div className="text-sm opacity-80">本日発表</div>
        </div>
        <div className="flex-1 bg-blue-600 rounded-2xl p-4">
          <div className="text-3xl font-bold">
            {new Set(stocks.map((s) => s.SectorNm)).size}
          </div>
          <div className="text-sm opacity-80">業種数</div>
        </div>
      </div>

      <p className="text-gray-500 text-sm mb-3">決算日が近い順</p>

      <div className="flex flex-col gap-3">
        {stocks.slice(0, 50).map((stock, i) => {
          const daysLeft = getDaysLeft(stock.Date);
          return (
            <div
              key={`${stock.Code}-${i}`}
              className="flex items-center justify-between bg-gray-900 rounded-xl p-4 border border-gray-800"
            >
              <div>
                <div className="font-bold">{stock.CoName}</div>
                <div className="text-gray-500 text-xs">
                  {stock.Code} | {stock.SectorNm} | {stock.Section}
                </div>
              </div>
              <div className="text-right">
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full text-white ${getBadgeColor(daysLeft)}`}
                >
                  {getBadgeLabel(daysLeft)}
                </span>
                <div className="text-gray-500 text-xs mt-1">{stock.Date}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}