"use client";

import { useEffect, useState } from "react";

type EarningsStock = {
  Date: string;
  Code: string;
  CoName: string;
  SectorNm: string;
  FQ: string;
  Section: string;
};

type ListedStock = {
  Code: string;
  CoName: string;
  S33Nm: string;
  MktNm: string;
};

type DisplayStock = {
  code: string;
  name: string;
  sector: string;
  market: string;
  earningsDate: string;
  fq: string;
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
  if (daysLeft < 0) return "bg-gray-700";
  if (daysLeft === 0) return "bg-red-500";
  if (daysLeft <= 7) return "bg-orange-500";
  return "bg-green-500";
}

function getBadgeLabel(daysLeft: number) {
  if (daysLeft < 0) return "";
  if (daysLeft === 0) return "本日";
  return `あと${daysLeft}日`;
}

export default function Home() {
  const [allStocks, setAllStocks] = useState<DisplayStock[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [sectorFilter, setSectorFilter] = useState("すべて");
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [showFavOnly, setShowFavOnly] = useState(false);
  const [earningsCount, setEarningsCount] = useState(0);

  useEffect(() => {
    const saved = localStorage.getItem("favorites");
    if (saved) {
      setFavorites(new Set(JSON.parse(saved)));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("favorites", JSON.stringify([...favorites]));
  }, [favorites]);

  useEffect(() => {
    Promise.all([
      fetch("/api/earnings").then((r) => r.json()),
      fetch("/api/stocks").then((r) => r.json()),
    ])
      .then(([earningsJson, stocksJson]) => {
        const earningsMap = new Map<string, EarningsStock>();
        if (earningsJson.data) {
          for (const e of earningsJson.data) {
            if (e.Date) earningsMap.set(e.Code, e);
          }
        }
        setEarningsCount(earningsMap.size);

        const listed: ListedStock[] = stocksJson.data || [];
        const merged: DisplayStock[] = listed.map((s) => {
          const earnings = earningsMap.get(s.Code);
          return {
            code: s.Code,
            name: earnings?.CoName || s.CoName,
            sector: earnings?.SectorNm || s.S33Nm,
            market: earnings?.Section || s.MktNm,
            earningsDate: earnings?.Date || "",
            fq: earnings?.FQ || "",
          };
        });

        merged.sort((a, b) => {
          if (a.earningsDate && !b.earningsDate) return -1;
          if (!a.earningsDate && b.earningsDate) return 1;
          return a.earningsDate.localeCompare(b.earningsDate);
        });

        setAllStocks(merged);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  function toggleFavorite(code: string) {
    const next = new Set(favorites);
    if (next.has(code)) {
      next.delete(code);
    } else {
      next.add(code);
    }
    setFavorites(next);
  }

  const sectors = [
    "すべて",
    ...Array.from(new Set(allStocks.map((s) => s.sector))).sort(),
  ];

  const filteredStocks = allStocks.filter((s) => {
    const matchesSearch =
      searchText === "" ||
      s.name.includes(searchText) ||
      s.code.includes(searchText) ||
      s.code.slice(0, 4).includes(searchText);
    const matchesSector =
      sectorFilter === "すべて" || s.sector === sectorFilter;
    const matchesFav = !showFavOnly || favorites.has(s.code);
    return matchesSearch && matchesSector && matchesFav;
  });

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
      <p className="text-gray-400 text-sm mb-6">
        全{allStocks.length}銘柄 / {earningsCount}社が決算予定
      </p>

      <div className="flex gap-3 mb-6">
        <div className="flex-1 bg-red-500 rounded-2xl p-4">
          <div className="text-3xl font-bold">{earningsCount}</div>
          <div className="text-sm opacity-80">決算予定</div>
        </div>
        <div className="flex-1 bg-blue-600 rounded-2xl p-4">
          <div className="text-3xl font-bold">{allStocks.length}</div>
          <div className="text-sm opacity-80">全銘柄</div>
        </div>
        <div className="flex-1 bg-yellow-600 rounded-2xl p-4">
          <div className="text-3xl font-bold">{favorites.size}</div>
          <div className="text-sm opacity-80">お気に入り</div>
        </div>
      </div>

      <input
        type="text"
        placeholder="🔍 銘柄名・コードで検索..."
        value={searchText}
        onChange={(e) => setSearchText(e.target.value)}
        className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 mb-3 outline-none focus:border-blue-500"
      />

      <div className="flex gap-3 mb-4">
        <select
          value={sectorFilter}
          onChange={(e) => setSectorFilter(e.target.value)}
          className="flex-1 bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white outline-none focus:border-blue-500"
        >
          {sectors.map((sector) => (
            <option key={sector} value={sector}>
              {sector === "すべて" ? "すべての業種" : sector}
            </option>
          ))}
        </select>
        <button
          onClick={() => setShowFavOnly(!showFavOnly)}
          className={`px-4 py-3 rounded-xl font-bold border transition-colors ${
            showFavOnly
              ? "bg-yellow-600 border-yellow-500 text-white"
              : "bg-gray-900 border-gray-700 text-gray-400"
          }`}
        >
          ⭐ {showFavOnly ? "ON" : "OFF"}
        </button>
      </div>

      <p className="text-gray-500 text-sm mb-3">
        {filteredStocks.length}件表示中
      </p>

      <div className="flex flex-col gap-3">
        {filteredStocks.slice(0, 50).map((stock, i) => {
          const daysLeft = getDaysLeft(stock.earningsDate);
          const isFav = favorites.has(stock.code);
          return (
            <div
              key={`${stock.code}-${i}`}
              className={`flex items-center justify-between bg-gray-900 rounded-xl p-4 border ${
                isFav ? "border-yellow-600" : "border-gray-800"
              }`}
            >
              <div className="flex items-center gap-3">
                <button
                  onClick={() => toggleFavorite(stock.code)}
                  className="text-2xl"
                >
                  {isFav ? "⭐" : "☆"}
                </button>
                <div>
                  <div className="font-bold">{stock.name}</div>
                  <div className="text-gray-500 text-xs">
                    {stock.code.slice(0, 4)} | {stock.sector} | {stock.market}
                  </div>
                </div>
              </div>
              <div className="text-right">
                {stock.earningsDate ? (
                  <>
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full text-white ${getBadgeColor(daysLeft)}`}
                    >
                      {getBadgeLabel(daysLeft)}
                    </span>
                    <div className="text-gray-500 text-xs mt-1">
                      {stock.earningsDate}
                    </div>
                  </>
                ) : (
                  <span className="text-gray-600 text-xs">予定なし</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}