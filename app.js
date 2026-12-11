let masterData = { pokemons: [], moves: [] };

// 全18タイプ相性表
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

function getTypeEffectiveness(moveType, defTypes) {
  let mult = 1.0;
  const chart = typeChart[moveType] || {};
  defTypes.forEach(t => {
    if (chart[t] !== undefined) mult *= chart[t];
  });
  return mult;
}

let matchStartTime = null;
let timerInterval = null;
let oppPartySlots = [null, null, null, null, null, null];
let activeOppSlot = 0; 
let atkState = { atk: 32, hp: 2, def: 0, nature: 0 };
let defState = { atk: 0, hp: 2, def: 0, nature: 0 };

// 対戦タイマー開始・リアルタイム更新
function startMatchTimer() {
  if (matchStartTime) return;
  matchStartTime = Date.now();
  timerInterval = setInterval(() => {
    const sec = Math.floor((Date.now() - matchStartTime) / 1000);
    const mm = String(Math.floor(sec / 60)).padStart(2, "0");
    const ss = String(sec % 60).padStart(2, "0");
    document.getElementById("timer-display").textContent = `対戦時間計測中: ${mm}:${ss}`;
  }, 1000);
}

function resetMatchTimer() {
  matchStartTime = null;
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
  document.getElementById("timer-display").textContent = "待機中（相手入力で開始）";
}

// 初期読み込み
document.addEventListener("DOMContentLoaded", async () => {
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn, .tab-content").forEach(el => el.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.target).classList.add("active");
      if (btn.dataset.target === "record-tab") renderRecords();
    });
  });

  const res = await fetch("./data/pokemon.json");
  masterData = await res.json();
  initSelectBoxes();
  updateMoveDropdown();
  applyDefaultEv("my");
  applyDefaultEv("opp");
  renderOppSlots();
  bindEvents();
  calculateDamage(id);
});

function initSelectBoxes() {
  const mySel = document.getElementById("my-pokemon");
  const oppSel = document.getElementById("opp-pokemon");

  masterData.pokemons.forEach((p, idx) => {
    mySel.add(new Option(p.name, idx));
    oppSel.add(new Option(p.name, idx));
  });
  oppSel.selectedIndex = 1;

  // マイ編成登録用の6枠セレクトボックス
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

function updateMoveDropdown() {
  const myP = masterData.pokemons[document.getElementById("my-pokemon").value];
  const moveSel = document.getElementById("move-select");
  moveSel.innerHTML = "";

  const allowedMoveNames = myP.moves || masterData.moves.map(m => m.name);
  allowedMoveNames.forEach(mName => {
    const moveIdx = masterData.moves.findIndex(m => m.name === mName);
    if (moveIdx !== -1) {
      moveSel.add(new Option(mName, moveIdx));
    }
  });
}

function applyDefaultEv(side) {
  const pIdx = document.getElementById(`${side}-pokemon`).value;
  const p = masterData.pokemons[pIdx];
  if (!p || !p.defaultEv) return;

  const bestAtk = Math.max(p.defaultEv.atk, p.defaultEv.spa);
  const bestDef = Math.max(p.defaultEv.def, p.defaultEv.spd);

  if (side === "my") {
    // 攻撃側として選んでも、防御側の初期耐久分（例: HP2）を差し引いた残りを計算
    atkState = { atk: bestAtk, hp: p.defaultEv.hp, def: 0, nature: 1.0 };
    syncStateToUI();
  } else if (side === "opp") {
    // 防御側として選んだ場合、攻撃側の初期攻撃分を差し引いて合計66以内に収める
    let hp = p.defaultEv.hp;
    let def = bestDef;
    let atk = bestAtk;
    if (atk + hp + def > 66) {
      atk = Math.max(0, 66 - (hp + def));
    }
    defState = { atk, hp, def, nature: 1.0 };
    syncStateToUI();
  }
}

function syncStateToUI() {
  document.getElementById("my-atk-ev").value = atkState.atk;
  document.getElementById("my-nature").value = atkState.nature;

  document.getElementById("opp-hp-ev").value = defState.hp;
  document.getElementById("opp-def-ev").value = defState.def;
  document.getElementById("opp-nature").value = defState.nature;
}

function bindEvents() {
  const inputs = [
    "my-pokemon", "my-atk-ev", "my-nature", "move-select",
    "opp-pokemon", "opp-hp-ev", "opp-def-ev", "opp-nature",
    "atk-rank", "def-rank", "my-item", "opp-item",
    "is-terastal", "is-critical", "is-double"
  ];
  inputs.forEach(id => {
    document.getElementById(id).addEventListener("input", () => {
      if (id.startsWith("opp-") || id === "def-rank") {
        startMatchTimer();
      }
      if (id === "my-pokemon") {
        applyDefaultEv("my");
        updateMoveDropdown();
      }
      if (id === "opp-pokemon") {
        applyDefaultEv("opp");
        assignToActiveSlot(document.getElementById("opp-pokemon").value);
      }
      calculateDamage();
    });
  });
}

// クイック努力値ボタン（0 or 32）
function setEv(side, stat, val) {
  if (side === "opp") startMatchTimer();
  document.getElementById(`${side}-${stat}-ev`).value = val;
  calculateDamage(`opp-${stat}-ev`); // どちらのボタンを押したか伝える
}


function calcStat(base, ev, natureRank, isHp) {
  if (isHp) return base + 75 + ev;
  const natureMult = natureRank === 1 ? 1.1 : natureRank === -1 ? 0.9 : 1.0;
  return Math.floor((base + 20 + ev) * natureMult);
}

function getRankMult(rank) {
  if (rank >= 0) return (2 + rank) / 2;
  return 2 / (2 - rank);
}

function calculateDamage(changedId = "") {
  const myP = masterData.pokemons[document.getElementById("my-pokemon").value];
  const oppP = masterData.pokemons[document.getElementById("opp-pokemon").value];
  const move = masterData.moves[document.getElementById("move-select").value];

  let myAtkEv = Number(document.getElementById("my-atk-ev").value);
  const myNature = Number(document.getElementById("my-nature").value);

  let oppHpEv = Number(document.getElementById("opp-hp-ev").value);
  let oppDefEv = Number(document.getElementById("opp-def-ev").value);
  const oppNature = Number(document.getElementById("opp-nature").value);

  // 【攻撃側の66上限チェック】
  const maxMyAtk = Math.max(0, 66 - (atkState.hp + atkState.def));
  if (myAtkEv > maxMyAtk) {
    myAtkEv = maxMyAtk;
    document.getElementById("my-atk-ev").value = myAtkEv;
  }
  atkState.atk = myAtkEv;
  atkState.nature = myNature;

  // 【防御側の66上限チェック】動かした方のスライダーを優先してもう片方を調整！
  const maxOppTotalDef = Math.max(0, 66 - defState.atk);
  if (oppHpEv + oppDefEv > maxOppTotalDef) {
    if (changedId === "opp-def-ev") {
      // 防御を動かしたときは、HPを削って防御を優先する
      oppHpEv = Math.max(0, maxOppTotalDef - oppDefEv);
      document.getElementById("opp-hp-ev").value = oppHpEv;
    } else {
      // HPを動かしたときは、防御を削ってHPを優先する
      oppDefEv = Math.max(0, maxOppTotalDef - oppHpEv);
      document.getElementById("opp-def-ev").value = oppDefEv;
    }
  }
  defState.hp = oppHpEv;
  defState.def = oppDefEv;
  defState.nature = oppNature;

  // 攻撃側・防御側それぞれの「残り使える努力値」を表示
  const myRemEv = Math.max(0, 66 - (atkState.atk + atkState.hp + atkState.def));
  const remEl = document.getElementById("my-rem-ev");
  remEl.textContent = myRemEv;
  remEl.style.color = myRemEv === 0 ? "#dc2626" : "inherit";

  const oppRemEv = Math.max(0, 66 - (defState.atk + defState.hp + defState.def));
  const oppRemEl = document.getElementById("opp-rem-ev");
  oppRemEl.textContent = oppRemEv;
  oppRemEl.style.color = oppRemEv === 0 ? "#dc2626" : "inherit";

  document.getElementById("my-atk-ev-val").textContent = myAtkEv;
  document.getElementById("opp-hp-ev-val").textContent = oppHpEv;
  document.getElementById("opp-def-ev-val").textContent = oppDefEv;
  document.getElementById("move-power").textContent = move.power;
  document.getElementById("move-cat").textContent = move.category;
  document.getElementById("move-type").textContent = move.type;

  const isPhys = move.category === "物理";
  let atkStat = calcStat(isPhys ? myP.stats.atk : myP.stats.spa, myAtkEv, myNature, false);
  let defStat = calcStat(isPhys ? oppP.stats.def : oppP.stats.spd, oppDefEv, oppNature, false);
  const hpStat = calcStat(oppP.stats.hp, oppHpEv, 1.0, true);

  document.getElementById("my-atk-stat").textContent = atkStat;
  document.getElementById("opp-hp-stat").textContent = hpStat;
  document.getElementById("opp-def-stat").textContent = defStat;

  const atkRank = Number(document.getElementById("atk-rank").value);
  const defRank = Number(document.getElementById("def-rank").value);
  const isCrit = document.getElementById("is-critical").checked;

  const effAtkRank = (isCrit && atkRank < 0) ? 0 : atkRank;
  const effDefRank = (isCrit && defRank > 0) ? 0 : defRank;

  atkStat = Math.floor(atkStat * getRankMult(effAtkRank));
  defStat = Math.floor(defStat * getRankMult(effDefRank));

  atkStat = Math.floor(atkStat * Number(document.getElementById("my-item").value));
  defStat = Math.floor(defStat * Number(document.getElementById("opp-item").value));

  let baseDmg = Math.floor(Math.floor(22 * move.power * atkStat / defStat) / 50) + 2;

  // ダブル範囲技補正（0.75倍）
  if (document.getElementById("is-double").checked) {
    baseDmg = Math.floor(baseDmg * 0.75);
  }

  // 急所（1.5倍）
  if (isCrit) {
    baseDmg = Math.floor(baseDmg * 1.5);
  }

  // タイプ一致・テラスタル補正
  const isTera = document.getElementById("is-terastal").checked;
  const isStab = myP.types.includes(move.type);
  const stabBadge = document.getElementById("stab-badge");

  if (isStab) {
    const mult = isTera ? 2.0 : 1.5;
    baseDmg = Math.floor(baseDmg * mult);
    stabBadge.textContent = `タイプ一致 ${mult}倍`;
    stabBadge.classList.add("stab-active");
  } else if (isTera) {
    baseDmg = Math.floor(baseDmg * 1.5);
    stabBadge.textContent = "テラスタル一致 1.5倍";
    stabBadge.classList.add("stab-active");
  } else {
    stabBadge.textContent = "タイプ不一致 1.0倍";
    stabBadge.classList.remove("stab-active");
  }

  // タイプ相性補正
  const eff = getTypeEffectiveness(move.type, oppP.types);
  baseDmg = Math.floor(baseDmg * eff);
  const effEl = document.getElementById("type-eff");
  effEl.textContent = `${eff}倍`;
  effEl.style.color = eff > 1 ? "#dc2626" : eff < 1 ? "#2563eb" : "#333";

  // 乱数16段階
  const minDmg = Math.floor(baseDmg * 0.85);
  const maxDmg = baseDmg;
  const minPct = ((minDmg / hpStat) * 100).toFixed(1);
  const maxPct = ((maxDmg / hpStat) * 100).toFixed(1);

  document.getElementById("dmg-range").textContent = `${minDmg} ～ ${maxDmg}`;
  document.getElementById("dmg-percent").textContent = `${minPct}% ～ ${maxPct}%`;

  const koEl = document.getElementById("ko-text");
  if (minDmg >= hpStat) koEl.textContent = "【 確定1発 (100%) 】";
  else if (maxDmg >= hpStat) koEl.textContent = "【 乱数1発 】";
  else if (minDmg * 2 >= hpStat) koEl.textContent = "【 確定2発 】";
  else koEl.textContent = "【 確定3発以上 】";

  const remPct = Math.max(0, 100 - maxPct);
  const remInt = Math.round(remPct);
  document.getElementById("rem-hp-text").textContent = `${remInt}%`;
  const bar = document.getElementById("hp-bar");
  bar.style.width = `${remPct}%`;
  bar.style.background = remPct > 50 ? "#22c55e" : remPct > 20 ? "#eab308" : "#ef4444";
}

// 指定したポケモンを現在の選択枠に登録する（重複禁止）
function assignToActiveSlot(pIdx) {
  if (pIdx === "" || isNaN(pIdx)) return;
  pIdx = Number(pIdx);

  const existingIdx = oppPartySlots.indexOf(pIdx);
  if (existingIdx !== -1 && existingIdx !== activeOppSlot) {
    activeOppSlot = existingIdx;
    renderOppSlots();
    return;
  }

  oppPartySlots[activeOppSlot] = pIdx;
  renderOppSlots();
}

// 相手6体スロットの描画
function renderOppSlots() {
  const container = document.getElementById("opp-slots");
  container.innerHTML = oppPartySlots.map((pIdx, slotIdx) => {
    const isActive = slotIdx === activeOppSlot ? "active-slot" : "";
    if (pIdx === null) {
      return `<button type="button" class="slot-btn ${isActive}" onclick="selectOppSlot(${slotIdx})">${slotIdx + 1}. 未登録</button>`;
    }
    const pName = masterData.pokemons[pIdx].name;
    return `<button type="button" class="slot-btn filled ${isActive}" onclick="selectOppSlot(${slotIdx})">${slotIdx + 1}. ${pName}</button>`;
  }).join("");
}

// 「＋ 今の相手を空き枠へ」ボタン
function registerOppSlot() {
  startMatchTimer();
  const currentOppIdx = Number(document.getElementById("opp-pokemon").value);

  if (oppPartySlots.includes(currentOppIdx)) {
    alert("そのポケモンはすでに登録されています！");
    return;
  }

  const emptyIdx = oppPartySlots.indexOf(null);
  if (emptyIdx === -1) {
    alert("6体すべて登録済みです！変更したい枠をクリックしてから相手ポケモンを選んでください。");
    return;
  }
  oppPartySlots[emptyIdx] = currentOppIdx;
  activeOppSlot = emptyIdx;
  renderOppSlots();
}

// スロットをクリックしたときの動作
function selectOppSlot(slotIdx) {
  startMatchTimer();
  activeOppSlot = slotIdx;
  const pIdx = oppPartySlots[slotIdx];

  if (pIdx !== null) {
    document.getElementById("opp-pokemon-search").value = "";
    filterPokemonList("opp", false);
    document.getElementById("opp-pokemon").value = pIdx;
    applyDefaultEv("opp");
    calculateDamage();
  }
  renderOppSlots();
}

// 全消去ボタン
function clearOppSlots() {
  oppPartySlots = [null, null, null, null, null, null];
  activeOppSlot = 0;
  renderOppSlots();
}


// 攻守入れ替え（ポケモンも努力値配分もそのまま入れ替える）
function swapSides() {
  const mySel = document.getElementById("my-pokemon");
  const oppSel = document.getElementById("opp-pokemon");

  // 先に入れ替え後のポケモン番号を記憶しておく
  const nextMyVal = oppSel.value;
  const nextOppVal = mySel.value;

  // 検索欄をクリアして全リストに戻す
  document.getElementById("my-pokemon-search").value = "";
  document.getElementById("opp-pokemon-search").value = "";
  filterPokemonList("my", false);
  filterPokemonList("opp", false);

  // 記憶しておいたポケモン番号をセット
  mySel.value = nextMyVal;
  oppSel.value = nextOppVal;

  // 努力値状態も入れ替え
  const tempState = { ...atkState };
  atkState = { ...defState };
  defState = tempState;

  syncStateToUI();
  updateMoveDropdown();
  calculateDamage();
}


function updateMyTeamDropdown() {
  const teams = JSON.parse(localStorage.getItem("pokemon_champions_teams") || "[]");
  const sel = document.getElementById("my-team-select");
  sel.innerHTML = `<option value="">-- フリー選択（全ポケモン） --</option>`;
  teams.forEach((t, idx) => {
    sel.add(new Option(t.name, idx));
  });
}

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

function deleteMyTeam(idx) {
  const teams = JSON.parse(localStorage.getItem("pokemon_champions_teams") || "[]");
  teams.splice(idx, 1);
  localStorage.setItem("pokemon_champions_teams", JSON.stringify(teams));
  updateMyTeamDropdown();
  renderRecords();
}

function recordMatch(result) {
  const elapsedSec = matchStartTime ? Math.floor((Date.now() - matchStartTime) / 1000) : 0;
  const affinity = document.querySelector('input[name="affinity"]:checked').value;
  const myName = masterData.pokemons[document.getElementById("my-pokemon").value].name;
  const oppName = masterData.pokemons[document.getElementById("opp-pokemon").value].name;

  const teamSel = document.getElementById("my-team-select");
  const teamName = teamSel.value === "" ? "フリー構築" : teamSel.options[teamSel.selectedIndex].text;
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

  resetMatchTimer();
  oppPartySlots = [null, null, null, null, null, null];
  activeOppSlot = 0;
  renderOppSlots();
  document.getElementById("opp-pokemon-search").value = "";
  filterPokemonList("opp", false);
  applyDefaultEv("opp");
  calculateDamage();
}

function renderRecords() {
  const records = JSON.parse(localStorage.getItem("pokemon_champions_records") || "[]");
  const wins = records.filter(r => r.result === "win").length;
  const loses = records.filter(r => r.result === "lose").length;
  const draws = records.filter(r => r.result === "draw").length;
  const rate = (wins + loses) > 0 ? ((wins / (wins + loses)) * 100).toFixed(1) : 0;
  const avgSec = records.length > 0 ? Math.round(records.reduce((sum, r) => sum + (r.durationSec || 0), 0) / records.length) : 0;

  document.getElementById("summary-text").textContent =
    `総対戦数: ${records.length}戦 | ${wins}勝 ${loses}敗 ${draws}分 (勝率: ${rate}%) | 平均試合時間: ${avgSec}秒`;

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

  const teams = JSON.parse(localStorage.getItem("pokemon_champions_teams") || "[]");
  document.getElementById("saved-teams-list").innerHTML = teams.map((t, idx) => {
    const memberNames = t.members.map(mIdx => masterData.pokemons[mIdx]?.name || "").join(" / ");
    return `<div class="saved-team-item"> <span><strong>${t.name}</strong>（${memberNames}）</span> <button type="button" class="del-btn" onclick="deleteMyTeam(${idx})">削除</button> </div>`;
  }).join("");

  const listEl = document.getElementById("history-list");
  listEl.innerHTML = records.map(r => `<div style="border-bottom:1px solid #eee; padding:8px 0; font-size:0.9rem;"> <strong>[${r.result.toUpperCase()}]</strong> ${r.date} | 編成: <strong>${r.teamName || "フリー"}</strong> | 相性:${r.affinity} | 時間:${r.durationSec}秒<br> <span style="color:#64748b;">相手構築: ${r.oppTeam && r.oppTeam.length ? r.oppTeam.join(", ") : r.oppName}</span> </div>`).join("");
}

// ひらがなをカタカナに自動変換する関数（「がぶ」→「ガブ」で検索できるようにする）
function hiraToKana(str) {
  return str.replace(/[\u3041-\u3096]/g, ch =>
    String.fromCharCode(ch.charCodeAt(0) + 0x60)
  );
}

// 文字入力による類似ヒット絞り込み処理
// 文字入力による類似ヒット絞り込み処理（autoSelect: 入力時は自動で1番上を選択）
function filterPokemonList(side, autoSelect = true) {
  const inputVal = document.getElementById(`${side}-pokemon-search`).value.trim();
  const keyword = hiraToKana(inputVal).toLowerCase();
  const sel = document.getElementById(`${side}-pokemon`);

  let sourceIndices = masterData.pokemons.map((_, idx) => idx);
  if (side === "my") {
    const teamIdx = document.getElementById("my-team-select").value;
    if (teamIdx !== "") {
      const teams = JSON.parse(localStorage.getItem("pokemon_champions_teams") || "[]");
      sourceIndices = teams[teamIdx].members;
    }
  }

  const matchedIndices = sourceIndices.filter(idx => {
    const pName = hiraToKana(masterData.pokemons[idx].name).toLowerCase();
    return pName.includes(keyword);
  });

  sel.innerHTML = "";
  if (matchedIndices.length === 0) {
    sel.add(new Option("一致するポケモンがいません", ""));
    return;
  }

  matchedIndices.forEach(idx => {
    sel.add(new Option(masterData.pokemons[idx].name, idx));
  });

  // 検索文字を打っているときだけ一番上の候補を自動選択する
  if (autoSelect) {
    if (side === "opp") {
      startMatchTimer();
      assignToActiveSlot(sel.value);
    }
    applyDefaultEv(side);
    if (side === "my") updateMoveDropdown();
    calculateDamage();
  }
}

