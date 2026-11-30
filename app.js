let masterData = { pokemons: [], moves: [] };

// 全18タイプ相性表（攻撃側タイプ -> 防御側タイプ: 倍率）※1倍は省略
const typeChart = {
  "ノーマル": { "いわ": 0.5, "ゴースト": 0, "はがね": 0.5 },
  "ほのお": { "ほのお": 0.5, "みず": 0.5, "くさ": 2, "こおり": 2, "むし": 2, "いわ": 0.5, "ドラゴン": 0.5, "はがね": 2 },
  "みず": { "ほのお": 2, "みず": 0.5, "くさ": 0.5, "じめん": 2, "いわ": 2, "ドラゴン": 0.5 },
  "でんき": { "みず": 2, "でんき": 0.5, "くさ": 0.5, "じめん": 0, "ひこう": 2, "ドラゴン": 0.5 },
  "くさ": { "ほのお": 0.5, "みず": 2, "くさ": 0.5, "どく": 0.5, "じめん": 2, "ひこう": 0.5, "むし": 0.5, "いわ": 2, "ドラゴン": 0.5, "はがね": 0.5 },
  "こおり": { "ほのお": 0.5, "みず": 0.5, "くさ": 2, "こおり": 0.5, "じめん": 2, "ひこう": 2, "ドラゴン": 2, "はがね": 0.5 },
  "かくとう": { "ノーマル": 2, "こおり": 2, "どく": 0.5, "ひこう": 0.5, "エスパー": 0.5, "むし": 0.5, "いわ": 2, "ゴースト": 0, "あく": 2, "はがね": 2, "フェアリー": 0.5 },
  "どく": { "くさ": 2, "どく": 0.5, "じめん": 0.5, "いわ": 0.5, "ゴースト": 0.5, "はがね": 0, "フェアリー": 2 },
  "じめん": { "ほのお": 2, "でんき": 2, "くさ": 0.5, "どく": 2, "ひこう": 0, "むし": 0.5, "いわ": 2, "はがね": 2 },
  "ひこう": { "でんき": 0.5, "くさ": 2, "かくとう": 2, "むし": 2, "いわ": 0.5, "はがね": 0.5 },
  "エスパー": { "かくとう": 2, "どく": 2, "エスパー": 0.5, "あく": 0, "はがね": 0.5 },
  "むし": { "ほのお": 0.5, "くさ": 2, "かくとう": 0.5, "どく": 0.5, "ひこう": 0.5, "エスパー": 2, "ゴースト": 0.5, "あく": 2, "はがね": 0.5, "フェアリー": 0.5 },
  "いわ": { "ほのお": 2, "こおり": 2, "かくとう": 0.5, "じめん": 0.5, "ひこう": 2, "むし": 2, "はがね": 0.5 },
  "ゴースト": { "ノーマル": 0, "エスパー": 2, "ゴースト": 2, "あく": 0.5 },
  "ドラゴン": { "ドラゴン": 2, "はがね": 0.5, "フェアリー": 0 },
  "あく": { "かくとう": 0.5, "エスパー": 2, "ゴースト": 2, "あく": 0.5, "フェアリー": 0.5 },
  "はがね": { "ほのお": 0.5, "みず": 0.5, "でんき": 0.5, "こおり": 2, "いわ": 2, "はがね": 0.5, "フェアリー": 2 },
  "フェアリー": { "ほのお": 0.5, "かくとう": 2, "どく": 0.5, "ドラゴン": 2, "あく": 2, "はがね": 0.5 }
};

// タイプ相性倍率を計算する関数
function getTypeEffectiveness(moveType, defTypes) {
  let mult = 1.0;
  const chart = typeChart[moveType] || {};
  defTypes.forEach(t => {
    if (chart[t] !== undefined) mult *= chart[t];
  });
  return mult;
}

let matchStartTime = null; // 対戦計測開始時刻
let oppPartySlots = [null, null, null, null, null, null]; // 相手6体仮登録用

// 初期読み込み
document.addEventListener("DOMContentLoaded", async () => {
  // タブ切り替え設定
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn, .tab-content").forEach(el => el.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.target).classList.add("active");
      if (btn.dataset.target === "record-tab") renderRecords();
    });
  });

  // JSONマスタデータの取得（GitHub Pages対応の相対パス）
  const res = await fetch("./data/pokemon.json");
  masterData = await res.json();
  initSelectBoxes();
  updateMoveDropdown();
  applyDefaultEv("my");
  applyDefaultEv("opp");
  renderOppSlots();
  bindEvents();
  calculateDamage();
});

// セレクトボックス初期化
function initSelectBoxes() {
  const mySel = document.getElementById("my-pokemon");
  const oppSel = document.getElementById("opp-pokemon");
  const moveSel = document.getElementById("move-select");

  masterData.pokemons.forEach((p, idx) => {
    mySel.add(new Option(p.name, idx));
    oppSel.add(new Option(p.name, idx));
  });
  oppSel.selectedIndex = 1; // 初期相手は別のポケモンに

  masterData.moves.forEach((m, idx) => {
    moveSel.add(new Option(m.name, idx));
  });
    // マイ編成登録用の6枠セレクトボックスを作成
  const teamContainer = document.getElementById("team-member-selects");
  teamContainer.innerHTML = "";
  for (let i = 0; i < 6; i++) {
    const sel = document.createElement("select");
    sel.id = `team-member-${i}`;
    masterData.pokemons.forEach((p, idx) => sel.add(new Option(p.name, idx)));
    teamContainer.appendChild(sel);
  }
  updateMyTeamDropdown();

}

// 攻撃側（自分）のポケモンに応じて、覚える技だけに選択肢を絞り込む
function updateMoveDropdown() {
  const myP = masterData.pokemons[document.getElementById("my-pokemon").value];
  const moveSel = document.getElementById("move-select");
  moveSel.innerHTML = "";

  // ポケモンに固有の技リストがあればそれだけを表示、なければ全技を表示
  const allowedMoveNames = myP.moves || masterData.moves.map(m => m.name);

  allowedMoveNames.forEach(mName => {
    const moveIdx = masterData.moves.findIndex(m => m.name === mName);
    if (moveIdx !== -1) {
      moveSel.add(new Option(mName, moveIdx));
    }
  });
}

// ポケモン選択時に最適な初期努力値をセット（爆速UI用）
function applyDefaultEv(side) {
  const pIdx = document.getElementById(`${side}-pokemon`).value;
  const p = masterData.pokemons[pIdx];
  if (!p || !p.defaultEv) return;

  if (side === "my") {
    const bestAtkEv = Math.max(p.defaultEv.atk, p.defaultEv.spa);
    document.getElementById("my-atk-ev").value = bestAtkEv;
  } else if (side === "opp") {
    document.getElementById("opp-hp-ev").value = p.defaultEv.hp;
    const bestDefEv = Math.max(p.defaultEv.def, p.defaultEv.spd);
    document.getElementById("opp-def-ev").value = bestDefEv;
  }
}

// イベント登録（リアルタイム計算＆相手操作でタイマー開始）
function bindEvents() {
  const inputs = [
    "my-pokemon", "my-atk-ev", "my-nature", "move-select", 
    "opp-pokemon", "opp-hp-ev", "opp-def-ev",
    "atk-rank", "def-rank", "my-item", "opp-item", "is-terastal", "is-critical" // ◀ 追加
  ];
  inputs.forEach(id => {
    document.getElementById(id).addEventListener("input", () => {
      if ((id.startsWith("opp-") || id === "def-rank") && !matchStartTime) {
        matchStartTime = Date.now();
      }
      if (id === "my-pokemon") {
        applyDefaultEv("my");
        updateMoveDropdown();
      }
      if (id === "opp-pokemon") applyDefaultEv("opp");

      calculateDamage();
    });
  });
}


// クイック努力値ボタン（0 or 32）
function setEv(side, stat, val) {
  if (side === "opp" && !matchStartTime) matchStartTime = Date.now();
  document.getElementById(`${side}-${stat}-ev`).value = val;
  calculateDamage();
}

// チャンピオンズ仕様の実数値計算（Lv50・V固定・努力値0〜32）
function calcStat(base, ev, nature, isHp) {
  if (isHp) return base + 75 + ev;
  return Math.floor((base + 20 + ev) * nature);
}

// ランク補正倍率（-6 ～ +6）
function getRankMult(rank) {
  if (rank >= 0) return (2 + rank) / 2;
  return 2 / (2 - rank);
}

// ダメージ計算メイン処理
function calculateDamage() {
  const myP = masterData.pokemons[document.getElementById("my-pokemon").value];
  const oppP = masterData.pokemons[document.getElementById("opp-pokemon").value];
  const move = masterData.moves[document.getElementById("move-select").value];

  // UI数値更新＆上限66ロック
  const myAtkEv = Number(document.getElementById("my-atk-ev").value);
  const myNature = Number(document.getElementById("my-nature").value);
  
  let oppHpEv = Number(document.getElementById("opp-hp-ev").value);
  let oppDefEv = Number(document.getElementById("opp-def-ev").value);

  // 相手側の合計が66を超えた場合、66以内に自動ロック
  if (oppHpEv + oppDefEv > 66) {
    oppDefEv = 66 - oppHpEv;
    document.getElementById("opp-def-ev").value = oppDefEv;
  }

  // 自分の残り努力値表示
  const myRemEv = Math.max(0, 66 - myAtkEv);
  const remEl = document.getElementById("my-rem-ev");
  remEl.textContent = myRemEv;
  remEl.style.color = myRemEv === 0 ? "#dc2626" : "inherit";

  document.getElementById("my-atk-ev-val").textContent = myAtkEv;
  document.getElementById("opp-hp-ev-val").textContent = oppHpEv;
  document.getElementById("opp-def-ev-val").textContent = oppDefEv;
  document.getElementById("move-power").textContent = move.power;
  document.getElementById("move-cat").textContent = move.category;
  document.getElementById("move-type").textContent = move.type;

    // 物理か特殊かで参照する種族値を切り替え
  const isPhys = move.category === "物理";
  let atkStat = calcStat(isPhys ? myP.stats.atk : myP.stats.spa, myAtkEv, myNature, false);
  let defStat = calcStat(isPhys ? oppP.stats.def : oppP.stats.spd, oppDefEv, 1.0, false);
  const hpStat = calcStat(oppP.stats.hp, oppHpEv, 1.0, true);

  document.getElementById("my-atk-stat").textContent = atkStat;
  document.getElementById("opp-hp-stat").textContent = hpStat;
  document.getElementById("opp-def-stat").textContent = defStat;

  // ランク補正の適用（急所時は攻撃ダウンと防御アップを無視）
  const atkRank = Number(document.getElementById("atk-rank").value);
  const defRank = Number(document.getElementById("def-rank").value);
  const isCrit = document.getElementById("is-critical").checked;

  const effAtkRank = (isCrit && atkRank < 0) ? 0 : atkRank;
  const effDefRank = (isCrit && defRank > 0) ? 0 : defRank;

  atkStat = Math.floor(atkStat * getRankMult(effAtkRank));
  defStat = Math.floor(defStat * getRankMult(effDefRank));

  // 持ち物補正（攻撃側・防御側）
  const myItemMult = Number(document.getElementById("my-item").value);
  const oppItemMult = Number(document.getElementById("opp-item").value);
  atkStat = Math.floor(atkStat * myItemMult);
  defStat = Math.floor(defStat * oppItemMult);

  // 基本ダメージ計算式（Lv50固定）
  let baseDmg = Math.floor(Math.floor(22 * move.power * atkStat / defStat) / 50) + 2;

  // 急所補正（1.5倍）
  if (isCrit) {
    baseDmg = Math.floor(baseDmg * 1.5);
  }

  // タイプ一致補正（通常1.5倍 / 一致テラスタル2.0倍）
  const isTera = document.getElementById("is-terastal").checked;
  if (myP.types.includes(move.type)) {
    baseDmg = Math.floor(baseDmg * (isTera ? 2.0 : 1.5));
  } else if (isTera) {
    // 元タイプと違うテラスタル技の場合（1.5倍）
    baseDmg = Math.floor(baseDmg * 1.5);
  }


  // タイプ相性補正 
  const eff = getTypeEffectiveness(move.type, oppP.types);
  baseDmg = Math.floor(baseDmg * eff);
  const effEl = document.getElementById("type-eff");
  effEl.textContent = `${eff}倍`;
  effEl.style.color = eff > 1 ? "#dc2626" : eff < 1 ? "#2563eb" : "#333";

  // 乱数16段階（0.85 ～ 1.00）
  const minDmg = Math.floor(baseDmg * 0.85);
  const maxDmg = baseDmg;
  const minPct = ((minDmg / hpStat) * 100).toFixed(1);
  const maxPct = ((maxDmg / hpStat) * 100).toFixed(1);

  document.getElementById("dmg-range").textContent = `${minDmg} ～ ${maxDmg}`;
  document.getElementById("dmg-percent").textContent = `${minPct}% ～ ${maxPct}%`;

  // 確定数判定＆HPバー更新
  const koEl = document.getElementById("ko-text");
  if (minDmg >= hpStat) koEl.textContent = "確定1発 (100%)";
  else if (maxDmg >= hpStat) koEl.textContent = "乱数1発";
  else if (minDmg * 2 >= hpStat) koEl.textContent = "確定2発";
  else koEl.textContent = "確定3発以上";

  const remPct = Math.max(0, 100 - maxPct);
  const bar = document.getElementById("hp-bar");
  bar.style.width = `${remPct}%`;
  bar.style.background = remPct > 50 ? "#22c55e" : remPct > 20 ? "#eab308" : "#ef4444";
}

// 相手6体スロットの描画
function renderOppSlots() {
  const container = document.getElementById("opp-slots");
  container.innerHTML = oppPartySlots.map((pIdx, slotIdx) => {
    if (pIdx === null) {
      return `<button type="button" class="slot-btn" onclick="selectOppSlot(${slotIdx})">${slotIdx + 1}. 未登録</button>`;
    }
    const pName = masterData.pokemons[pIdx].name;
    return `<button type="button" class="slot-btn filled" onclick="selectOppSlot(${slotIdx})">${slotIdx + 1}. ${pName}</button>`;
  }).join("");
}

// 現在の相手ポケモンを空きスロットに登録
function registerOppSlot() {
  if (!matchStartTime) matchStartTime = Date.now();
  const currentOppIdx = Number(document.getElementById("opp-pokemon").value);
  const emptyIdx = oppPartySlots.indexOf(null);
  if (emptyIdx === -1) {
    alert("6体すべて登録済みです！上書きしたい枠をクリックしてから調整してください。");
    return;
  }
  oppPartySlots[emptyIdx] = currentOppIdx;
  renderOppSlots();
}

// スロットをクリックして防御側に呼び出し
function selectOppSlot(slotIdx) {
  if (!matchStartTime) matchStartTime = Date.now();
  const pIdx = oppPartySlots[slotIdx];
  if (pIdx === null) {
    oppPartySlots[slotIdx] = Number(document.getElementById("opp-pokemon").value);
    renderOppSlots();
  } else {
    document.getElementById("opp-pokemon").value = pIdx;
    applyDefaultEv("opp");
    calculateDamage();
  }
}

// 攻守入れ替え（自分と相手のポケモンを入れ替える）
function swapSides() {
  const mySel = document.getElementById("my-pokemon");
  const oppSel = document.getElementById("opp-pokemon");
  const temp = mySel.value;
  mySel.value = oppSel.value;
  oppSel.value = temp;
  applyDefaultEv("my");
  applyDefaultEv("opp");
  updateMoveDropdown();
  calculateDamage();
}

// マイ編成ドロップダウンの更新
function updateMyTeamDropdown() {
  const teams = JSON.parse(localStorage.getItem("pokemon_champions_teams") || "[]");
  const sel = document.getElementById("my-team-select");
  sel.innerHTML = `<option value="">-- フリー選択（全ポケモン） --</option>`;
  teams.forEach((t, idx) => {
    sel.add(new Option(t.name, idx));
  });
}

// マイ編成を選んだときに出場ポケモン選択肢をその6体に絞る
function onSelectMyTeam() {
  const teamIdx = document.getElementById("my-team-select").value;
  const mySel = document.getElementById("my-pokemon");
  mySel.innerHTML = "";

  if (teamIdx === "") {
    masterData.pokemons.forEach((p, idx) => mySel.add(new Option(p.name, idx)));
  } else {
    const teams = JSON.parse(localStorage.getItem("pokemon_champions_teams") || "[]");
    const team = teams[teamIdx];
    team.members.forEach(pIdx => {
      mySel.add(new Option(masterData.pokemons[pIdx].name, pIdx));
    });
  }
  applyDefaultEv("my");
  updateMoveDropdown();
  calculateDamage();
}

// 新しいマイ編成を保存
function saveMyTeam() {
  const name = document.getElementById("new-team-name").value.trim();
  if (!name) {
    alert("編成名を入力してください！");
    return;
  }
  const members = [];
  for (let i = 0; i < 6; i++) {
    members.push(Number(document.getElementById(`team-member-${i}`).value));
  }
  const teams = JSON.parse(localStorage.getItem("pokemon_champions_teams") || "[]");
  teams.push({ name, members });
  localStorage.setItem("pokemon_champions_teams", JSON.stringify(teams));

  document.getElementById("new-team-name").value = "";
  updateMyTeamDropdown();
  renderRecords();
  alert(`編成「${name}」を保存しました！`);
}

// マイ編成の削除
function deleteMyTeam(idx) {
  const teams = JSON.parse(localStorage.getItem("pokemon_champions_teams") || "[]");
  teams.splice(idx, 1);
  localStorage.setItem("pokemon_champions_teams", JSON.stringify(teams));
  updateMyTeamDropdown();
  renderRecords();
}

// 勝敗ボタン押下：自動戦績登録＆リセット（編成名・相手6体も記録）
function recordMatch(result) {
  const elapsedSec = matchStartTime ? Math.floor((Date.now() - matchStartTime) / 1000) : 0;
  const affinity = document.querySelector('input[name="affinity"]:checked').value;
  const myName = masterData.pokemons[document.getElementById("my-pokemon").value].name;
  const oppName = masterData.pokemons[document.getElementById("opp-pokemon").value].name;

  // 使用していたマイ編成名を取得
  const teamSel = document.getElementById("my-team-select");
  const teamName = teamSel.value === "" ? "フリー構築" : teamSel.options[teamSel.selectedIndex].text;

  // 仮登録されていた相手6体の名前リストを取得
  const oppTeamNames = oppPartySlots.filter(idx => idx !== null).map(idx => masterData.pokemons[idx].name);

  const records = JSON.parse(localStorage.getItem("pokemon_champions_records") || "[]");
  records.unshift({
    date: new Date().toLocaleString("ja-JP"),
    result,
    teamName,
    myName,
    oppName,
    oppTeam: oppTeamNames,
    affinity,
    durationSec: elapsedSec
  });
  localStorage.setItem("pokemon_champions_records", JSON.stringify(records));

  alert(`戦績を記録しました！（編成: ${teamName} / 時間: ${elapsedSec}秒）\n画面をリセットします。`);

  // リセット処理
  matchStartTime = null;
  oppPartySlots = [null, null, null, null, null, null];
  renderOppSlots();
  applyDefaultEv("opp");
  calculateDamage();
}

// 戦績一覧・編成別勝率・登録済み編成の描画
function renderRecords() {
  const records = JSON.parse(localStorage.getItem("pokemon_champions_records") || "[]");
  const wins = records.filter(r => r.result === "win").length;
  const loses = records.filter(r => r.result === "lose").length;
  const draws = records.filter(r => r.result === "draw").length;
  const rate = (wins + loses) > 0 ? ((wins / (wins + loses)) * 100).toFixed(1) : 0;
  const avgSec = records.length > 0 ? Math.round(records.reduce((sum, r) => sum + (r.durationSec || 0), 0) / records.length) : 0;

  document.getElementById("summary-text").textContent =
    `総対戦数: ${records.length}戦 | ${wins}勝 ${loses}敗 ${draws}分 (勝率: ${rate}%) | 平均試合時間: ${avgSec}秒`;

  // 編成ごとの勝率集計
  const teamMap = {};
  records.forEach(r => {
    const t = r.teamName || "フリー構築";
    if (!teamMap[t]) teamMap[t] = { win: 0, lose: 0, draw: 0 };
    teamMap[t][r.result]++;
  });

  const statsEl = document.getElementById("team-stats-list");
  statsEl.innerHTML = Object.entries(teamMap).map(([name, st]) => {
    const tRate = (st.win + st.lose) > 0 ? ((st.win / (st.win + st.lose)) * 100).toFixed(1) : 0;
    return `<div class="team-stat-badge"><strong>${name}</strong>: ${tRate}% (${st.win}勝${st.lose}敗)</div>`;
  }).join("");

  // 保存済みマイ編成の一覧表示
  const teams = JSON.parse(localStorage.getItem("pokemon_champions_teams") || "[]");
  document.getElementById("saved-teams-list").innerHTML = teams.map((t, idx) => {
    const memberNames = t.members.map(mIdx => masterData.pokemons[mIdx]?.name || "").join(" / ");
    return `
      <div class="saved-team-item">
        <span><strong>${t.name}</strong>（${memberNames}）</span>
        <button type="button" class="del-btn" onclick="deleteMyTeam(${idx})">削除</button>
      </div>
    `;
  }).join("");

  // 対戦履歴一覧
  const listEl = document.getElementById("history-list");
  listEl.innerHTML = records.map(r => `
    <div style="border-bottom:1px solid #eee; padding:8px 0; font-size:0.9rem;">
      <strong>[${r.result.toUpperCase()}]</strong> ${r.date} | 編成: <strong>${r.teamName || "フリー"}</strong> | 相性:${r.affinity} | 時間:${r.durationSec}秒<br>
      <span style="color:#64748b;">相手構築: ${r.oppTeam && r.oppTeam.length ? r.oppTeam.join(", ") : r.oppName}</span>
    </div>
  `).join("");
}

