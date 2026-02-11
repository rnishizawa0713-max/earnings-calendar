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

type Portfolio = {
  id: string;
  name: string;
  codes: string[];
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
  const [earningsCount, setEarningsCount] = useState(0);

  // ★ ポートフォリオ機能
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [activePortfolio, setActivePortfolio] = useState("すべて");
  const [showPortfolioPanel, setShowPortfolioPanel] = useState(false);
  const [newPortfolioName, setNewPortfolioName] = useState("");
  const [addingTo, setAddingTo] = useState<string | null>(null);

  // localStorage から復元
  useEffect(() => {
    const saved = localStorage.getItem("portfolios");
    if (saved) {
      setPortfolios(JSON.parse(saved));
    }
  }, []);

  // localStorage に保存
  useEffect(() => {
    localStorage.setItem("portfolios", JSON.stringify(portfolios));
  }, [portfolios]);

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

  // ★ ポートフォリオ操作関数
  function createPortfolio() {
    if (!newPortfolioName.trim()) return;
    const newP: Portfolio = {
      id: Date.now().toString(),
      name: newPortfolioName.trim(),
      codes: [],
    };
    setPortfolios([...portfolios, newP]);
    setNewPortfolioName("");
  }

  function deletePortfolio(id: string) {
    setPortfolios(portfolios.filter((p) => p.id !== id));
    if (activePortfolio === id) setActivePortfolio("すべて");
  }

  function toggleStockInPortfolio(portfolioId: string, code: string) {
    setPortfolios(
      portfolios.map((p) => {
        if (p.id !== portfolioId) return p;
        const has = p.codes.includes(code);
        return {
          ...p,
          codes: has ? p.codes.filter((c) => c !== code) : [...p.codes, code],
        };
      })
    );
  }

  function isInAnyPortfolio(code: string) {
    return portfolios.some((p) => p.codes.includes(code));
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
    const matchesPortfolio =
      activePortfolio === "すべて" ||
      portfolios.find((p) => p.id === activePortfolio)?.codes.includes(s.code);
    return matchesSearch && matchesSector && matchesPortfolio;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
        <p className="text-gray-400">データを読み込み中...</p>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-gray-950 text-white p-4 sm:p-6">
      <h1 className="text-2xl font-bold">📊 決算カレンダー</h1>
      <p className="text-gray-400 text-sm mb-6">
        全{allStocks.length}銘柄 / {earningsCount}社が決算予定
      </p>

      <div className="flex gap-3 mb-6">
        <div className="flex-1 bg-red-500 rounded-2xl p-4">
          <div className="text-2xl sm:text-3xl font-bold">{earningsCount}</div>
          <div className="text-sm opacity-80">決算予定</div>
        </div>
        <div className="flex-1 bg-blue-600 rounded-2xl p-4">
          <div className="text-2xl sm:text-3xl font-bold">{allStocks.length}</div>
          <div className="text-sm opacity-80">全銘柄</div>
        </div>
        <div className="flex-1 bg-purple-600 rounded-2xl p-4">
          <div className="text-2xl sm:text-3xl font-bold">{portfolios.length}</div>
          <div className="text-xs sm:text-sm opacity-80">ポートフォリオ</div>
        </div>
      </div>

      {/* ★ ポートフォリオ管理ボタン */}
      <button
        onClick={() => setShowPortfolioPanel(!showPortfolioPanel)}
        className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-left text-white mb-3 flex justify-between items-center"
      >
        <span>📁 ポートフォリオ管理</span>
        <span className="text-gray-500">{showPortfolioPanel ? "▲" : "▼"}</span>
      </button>

      {/* ★ ポートフォリオ管理パネル */}
      {showPortfolioPanel && (
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 mb-3">
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              placeholder="新しいポートフォリオ名..."
              value={newPortfolioName}
              onChange={(e) => setNewPortfolioName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createPortfolio()}
              className="flex-1 bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-500 outline-none text-sm"
            />
            <button
              onClick={createPortfolio}
              className="bg-purple-600 px-4 py-2 rounded-lg text-sm font-bold"
            >
              作成
            </button>
          </div>
          {portfolios.length === 0 ? (
            <p className="text-gray-500 text-sm">
              ポートフォリオがありません。上の入力欄から作成してください。
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {portfolios.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between bg-gray-800 rounded-lg px-3 py-2"
                >
                  <span className="text-sm">
                    📁 {p.name}（{p.codes.length}銘柄）
                  </span>
                  <button
                    onClick={() => deletePortfolio(p.id)}
                    className="text-red-400 text-xs hover:text-red-300"
                  >
                    削除
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <input
        type="text"
        placeholder="🔍 銘柄名・コードで検索..."
        value={searchText}
        onChange={(e) => setSearchText(e.target.value)}
        className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 mb-3 outline-none focus:border-blue-500"
      />

      <div className="flex gap-3 mb-3">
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
      </div>

      {/* ★ ポートフォリオタブ */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        <button
          onClick={() => setActivePortfolio("すべて")}
          className={`px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap border transition-colors ${
            activePortfolio === "すべて"
              ? "bg-purple-600 border-purple-500 text-white"
              : "bg-gray-900 border-gray-700 text-gray-400"
          }`}
        >
          すべて
        </button>
        {portfolios.map((p) => (
          <button
            key={p.id}
            onClick={() => setActivePortfolio(p.id)}
            className={`px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap border transition-colors ${
              activePortfolio === p.id
                ? "bg-purple-600 border-purple-500 text-white"
                : "bg-gray-900 border-gray-700 text-gray-400"
            }`}
          >
            {p.name}({p.codes.length})
          </button>
        ))}
      </div>

      <p className="text-gray-500 text-sm mb-3">
        {filteredStocks.length}件表示中
      </p>

      <div className="flex flex-col gap-3">
        {filteredStocks.slice(0, 50).map((stock, i) => {
          const daysLeft = getDaysLeft(stock.earningsDate);
          const inPortfolio = isInAnyPortfolio(stock.code);
          return (
            <div
              key={`${stock.code}-${i}`}
              className={`bg-gray-900 rounded-xl p-4 border ${
                inPortfolio ? "border-purple-600" : "border-gray-800"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {/* ★ ＋ボタン（ポートフォリオに追加） */}
                  <button
                    onClick={() =>
                      setAddingTo(addingTo === stock.code ? null : stock.code)
                    }
                    className={`w-8 h-8 rounded-full border text-sm font-bold flex items-center justify-center ${
                      inPortfolio
                        ? "border-purple-500 text-purple-400"
                        : "border-gray-600 text-gray-400"
                    }`}
                  >
                    {addingTo === stock.code ? "×" : "+"}
                  </button>
                  <div>
                    <div className="font-bold">{stock.name}</div>
                    <div className="text-gray-500 text-xs">
                      {stock.code.slice(0, 4)} | {stock.sector} |{" "}
                      {stock.market}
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

              {/* ★ ポートフォリオ選択ドロップダウン */}
              {addingTo === stock.code && portfolios.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-gray-800">
                  {portfolios.map((p) => {
                    const isIn = p.codes.includes(stock.code);
                    return (
                      <button
                        key={p.id}
                        onClick={() =>
                          toggleStockInPortfolio(p.id, stock.code)
                        }
                        className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                          isIn
                            ? "bg-purple-600 border-purple-500 text-white"
                            : "bg-gray-800 border-gray-600 text-gray-400"
                        }`}
                      >
                        {isIn ? "✓ " : ""}
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              )}
              {addingTo === stock.code && portfolios.length === 0 && (
                <p className="text-gray-500 text-xs mt-3 pt-3 border-t border-gray-800">
                  先にポートフォリオを作成してください
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}