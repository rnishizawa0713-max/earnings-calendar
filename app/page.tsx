const stocks = [
  { code: "7203", name: "トヨタ自動車",   earnings: "2026-02-06", daysLeft: 0  },
  { code: "6758", name: "ソニーグループ", earnings: "2026-02-12", daysLeft: 5  },
  { code: "9984", name: "ソフトバンクG",  earnings: "2026-02-13", daysLeft: 6  },
  { code: "8306", name: "三菱UFJ FG",     earnings: "2026-02-14", daysLeft: 7  },
  { code: "6861", name: "キーエンス",     earnings: "2026-02-20", daysLeft: 13 },
  { code: "9433", name: "KDDI",           earnings: "2026-02-27", daysLeft: 20 },
];

function getBadgeColor(daysLeft: number) {
  if (daysLeft === 0) {
    return "bg-red-500";
  } else if (daysLeft <= 7) {
    return "bg-orange-500";
  } else {
    return "bg-green-500";
  }
}

function getBadgeLabel(daysLeft: number) {
  if (daysLeft === 0) {
    return "本日";
  } else {
    return `あと${daysLeft}日`;
  }
}

export default function Home() {
  // --- ★ 追加：条件に合う銘柄だけを取り出す ---
  const todayCount = stocks.filter((s) => s.daysLeft === 0).length;
  const weekCount = stocks.filter((s) => s.daysLeft > 0 && s.daysLeft <= 7).length;

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6">
      <h1 className="text-2xl font-bold">📊 マイポートフォリオ</h1>
      <p className="text-gray-400 text-sm mb-6">{stocks.length}銘柄を監視中</p>

      {/* --- ★ 追加：サマリーカード --- */}
      <div className="flex gap-3 mb-6">
        <div className="flex-1 bg-red-500 rounded-2xl p-4">
          <div className="text-3xl font-bold">{todayCount}</div>
          <div className="text-sm opacity-80">本日発表</div>
        </div>
        <div className="flex-1 bg-orange-500 rounded-2xl p-4">
          <div className="text-3xl font-bold">{weekCount}</div>
          <div className="text-sm opacity-80">今週発表</div>
        </div>
      </div>

      <p className="text-gray-500 text-sm mb-3">決算日が近い順</p>

      <div className="flex flex-col gap-3">
        {stocks.map((stock) => (
          <div
            key={stock.code}
            className="flex items-center justify-between bg-gray-900 rounded-xl p-4 border border-gray-800"
          >
            <div>
              <div className="font-bold">{stock.name}</div>
              <div className="text-gray-500 text-xs">{stock.code}</div>
            </div>
            <div className="text-right">
              <span className={`text-xs font-bold px-3 py-1 rounded-full text-white ${getBadgeColor(stock.daysLeft)}`}>
                {getBadgeLabel(stock.daysLeft)}
              </span>
              <div className="text-gray-500 text-xs mt-1">{stock.earnings}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}