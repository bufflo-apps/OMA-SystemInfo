"use strict";
const invoke = window.__TAURI__?.core?.invoke;
const DEMO = !invoke;

const THEMES = ["black","dark-green","navy","dark-gray","caramel","light-gray","slate","beige-pink","lavender","clean-white"];
const THEME_LABELS = {black:"Black","dark-green":"Dark Green",navy:"Navy","dark-gray":"Dark Gray",
  caramel:"Cafe Caramel","light-gray":"Light Gray",slate:"Slate Blue","beige-pink":"Beige Pink",
  lavender:"Lavender","clean-white":"Clean White"};

const I18N = {
  en:{menuFile:"File",menuEdit:"Edit",menuTools:"Tools",menuHelp:"Help",
    refreshNow:"Refresh now",quit:"Quit",copySummary:"Copy summary",clearGraph:"Clear graph",
    pause:"Pause",resume:"Resume",settings:"Settings",about:"About",close:"Close",
    readOnly:"Read-only — nothing is changed",
    uptime:"Uptime",refreshEvery:"Refresh every",
    cpu:"CPU",memory:"Memory",disk:"Disk (/)",network:"Network",temperature:"Temperature",
    graphTitle:"CPU / Memory (recent readings)",
    summaryTitle:"Summary (copyable)",
    summaryHint:"The same text the Copy button puts on the clipboard. Sensors this computer does not expose show as n/a — never a made-up number.",
    cores:(n)=>`${n} cores`,
    load:(a,b,c)=>`load ${a} ${b} ${c}`,
    memSub:(used,total,avail,cached,swapUsed,swapTotal)=>
      `${used} / ${total} GB used · ${avail} GB available · cache ${cached} GB · swap ${swapUsed} / ${swapTotal} GB`,
    diskSub:(used,total,rd,wr)=>`${used} / ${total} GB used · read ${rd} MB/s · write ${wr} MB/s`,
    netValue:(down,up)=>`↓ ${down} Mbps  ↑ ${up} Mbps`,
    netSub:(down,up)=>`Since boot: ↓ ${down} GB · ↑ ${up} GB (loopback excluded)`,
    tempNa:"n/a",tempNoSensor:"No temperature sensor exposed on this computer",
    tempSource:(s)=>`Sensor: ${s}`,
    gpuNa:"n/a",gpuNoSensor:"No GPU usage source (nvidia-smi / AMD sysfs) on this computer",
    gpuSub:(name,temp)=>`${name}${temp ? ` · ${temp}` : ""}`,
    kernel:(k)=>`kernel ${k}`,
    loading:"Reading system info…",loaded:"System info updated",
    failed:"Failed",copied:"Summary copied",copyFailed:"Copy failed",
    theme:"Theme",language:"Language",saveClose:"Save & Close",
    settingsSaved:"Settings saved",dataFile:"Settings file: ",
    aboutText:"Live system info for Linux, split from the BuffloALL system module: CPU (total and per core), memory and swap, root disk usage and read/write rate, network down/up speed, temperature, GPU and uptime, plus a copyable text summary. Read-only: it never kills programs, drops caches or changes any setting, and needs no root or password. Temperature comes from hwmon sensors and GPU usage from nvidia-smi or AMD sysfs; where a computer exposes neither (for example many Intel iGPUs), the card honestly shows n/a.",
    snapFail:(e)=>`Could not read system info: ${e}`,
    demoNote:"Demo preview (not connected to the desktop) — numbers are made up",
    paused:"Paused — press Resume to keep watching",
    updatedAt:(time,sec)=>`Updated ${time} · every ${sec}s`},
  ko:{menuFile:"파일",menuEdit:"편집",menuTools:"도구",menuHelp:"도움말",
    refreshNow:"지금 새로고침",quit:"종료",copySummary:"요약 복사",clearGraph:"그래프 지우기",
    pause:"일시정지",resume:"계속 보기",settings:"설정",about:"정보",close:"닫기",
    readOnly:"읽기 전용 — 아무것도 바꾸지 않아요",
    uptime:"켜진 시간",refreshEvery:"새로고침 간격",
    cpu:"CPU",memory:"메모리",disk:"디스크 (/)",network:"네트워크",temperature:"온도",
    graphTitle:"CPU / 메모리 (최근 측정)",
    summaryTitle:"요약 (복사 가능)",
    summaryHint:"복사 버튼이 클립보드에 넣는 것과 같은 내용이에요. 이 컴퓨터가 보여주지 않는 센서는 지어낸 숫자 대신 n/a로 나와요.",
    cores:(n)=>`${n}코어`,
    load:(a,b,c)=>`부하 ${a} ${b} ${c}`,
    memSub:(used,total,avail,cached,swapUsed,swapTotal)=>
      `${used} / ${total} GB 사용 · 사용 가능 ${avail} GB · 캐시 ${cached} GB · 스왑 ${swapUsed} / ${swapTotal} GB`,
    diskSub:(used,total,rd,wr)=>`${used} / ${total} GB 사용 · 읽기 ${rd} MB/s · 쓰기 ${wr} MB/s`,
    netValue:(down,up)=>`↓ ${down} Mbps  ↑ ${up} Mbps`,
    netSub:(down,up)=>`부팅 후 누적: ↓ ${down} GB · ↑ ${up} GB (루프백 제외)`,
    tempNa:"n/a",tempNoSensor:"이 컴퓨터에는 온도 센서가 노출돼 있지 않아요",
    tempSource:(s)=>`센서: ${s}`,
    gpuNa:"n/a",gpuNoSensor:"이 컴퓨터에는 GPU 사용률 출처(nvidia-smi / AMD sysfs)가 없어요",
    gpuSub:(name,temp)=>`${name}${temp ? ` · ${temp}` : ""}`,
    kernel:(k)=>`커널 ${k}`,
    loading:"시스템 정보 읽는 중…",loaded:"시스템 정보를 갱신했어요",
    failed:"실패했어요",copied:"요약을 복사했어요",copyFailed:"복사에 실패했어요",
    theme:"테마",language:"언어",saveClose:"저장하고 닫기",
    settingsSaved:"설정을 저장했어요",dataFile:"설정 파일: ",
    aboutText:"BuffloALL 시스템 모듈에서 분리한 리눅스 실시간 시스템 정보예요: CPU(전체·코어별), 메모리와 스왑, 루트 디스크 사용량과 읽기/쓰기 속도, 네트워크 다운/업 속도, 온도, GPU, 켜진 시간, 그리고 복사 가능한 텍스트 요약을 보여줘요. 읽기 전용이라 프로그램을 종료하거나 캐시를 비우거나 설정을 바꾸지 않고, 루트나 비밀번호도 필요 없어요. 온도는 hwmon 센서, GPU 사용률은 nvidia-smi나 AMD sysfs에서 가져오며, 둘 다 없는 컴퓨터(예: 많은 인텔 내장 그래픽)에서는 정직하게 n/a로 표시해요.",
    snapFail:(e)=>`시스템 정보를 읽지 못했어요: ${e}`,
    demoNote:"데모 미리보기 (데스크톱과 연결 안 됨) — 숫자는 가짜예요",
    paused:"일시정지 — 계속 보기를 누르면 다시 봐요",
    updatedAt:(time,sec)=>`${time} 갱신 · ${sec}초마다`}
};

let settings = {theme:"caramel",lang:"en",refresh_sec:1};
let dataPathStr = "";
let paused = false;
let timer = null;
let history = [];          // [{cpu, mem}] recent readings, max 90
let lastSummary = "";
let demoTick = 0;
const $ = (id) => document.getElementById(id);
const t = () => I18N[settings.lang === "ko" ? "ko" : "en"];
const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1);
const f2 = (v) => (Math.round(v * 100) / 100).toFixed(2);
const gb = (mb) => f1(mb / 1024);

function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => el.classList.add("hidden"), 2600);
}

// --- common progress status window: task name, current item, indeterminate ---
function progEnsure() {
  if (document.getElementById("progOverlay")) return;
  const d = document.createElement("div");
  d.id = "progOverlay"; d.hidden = true;
  d.innerHTML = '<div class="prog-card" role="status" aria-live="polite">' +
    '<div class="prog-title" id="progTitle"></div>' +
    '<div class="prog-item" id="progItem"></div>' +
    '<div class="prog-track"><div class="prog-fill indet" id="progFill"></div></div>' +
    '<div class="prog-meta"><span id="progPct"></span><span id="progCount"></span></div></div>';
  document.body.appendChild(d);
}
function progShow(title, item) {
  progEnsure();
  document.getElementById("progTitle").textContent = title || "";
  const it = document.getElementById("progItem");
  it.textContent = item || ""; it.title = item || "";
  document.getElementById("progOverlay").hidden = false;
}
function progHide() {
  const d = document.getElementById("progOverlay");
  if (d) d.hidden = true;
}

function showResult(kind, text) {
  const bar = $("resultBar");
  bar.className = "result " + kind;
  $("resultText").textContent = text;
  bar.classList.remove("hidden");
}

async function call(cmd, args) {
  if (DEMO) return null;
  return invoke(cmd, args);
}

function fmtUptime(sec) {
  const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function setBar(id, pct) {
  const el = $(id);
  el.style.width = `${Math.max(0, Math.min(100, pct || 0))}%`;
  el.classList.toggle("hot", (pct || 0) >= 90);
}

function demoSnapshot() {
  demoTick++;
  const wave = 0.5 + 0.5 * Math.sin(demoTick / 4);
  const cpu = 18 + wave * 45;
  const snap = {
    ts: Math.floor(Date.now() / 1000), hostname: "demo-pc",
    os_name: "Xubuntu 24.04 LTS", kernel: "6.8.0",
    cpu_model: "AMD Ryzen 7 5800X", cpu_cores: 8, cpu_pct: cpu,
    cpu_per_core: Array.from({length: 8}, (_, i) => Math.max(2, cpu + Math.sin(demoTick / 3 + i) * 18)),
    load: [1.2, 0.9, 0.7],
    mem: {total_mb: 32768, used_mb: 13500 + wave * 1200, available_mb: 18000,
      cached_mb: 5200, buffers_mb: 400, swap_total_mb: 4096, swap_used_mb: 120, pct: 43 + wave * 4},
    disk_pct: 52, disk_total_gb: 931, disk_used_gb: 484,
    disk_read_mbps: wave * 42, disk_write_mbps: wave * 18,
    net_down_mbps: wave * 120, net_up_mbps: wave * 14,
    net_rx_bytes: 84e9, net_tx_bytes: 12e9,
    temp_c: 57 + wave * 9, temp_source: "k10temp",
    gpu_pct: null, gpu_name: null, gpu_temp_c: null,
    uptime_sec: 2 * 86400 + 5 * 3600 + demoTick * settings.refresh_sec
  };
  return {snapshot: snap, summary:
`OMA-SystemInfo — demo-pc
OS: Xubuntu 24.04 LTS (kernel 6.8.0)
CPU: ${Math.round(cpu)}%  AMD Ryzen 7 5800X (8 cores)  load 1.20 0.90 0.70
Memory: 45%  13.8 / 32.0 GB used, 17.6 GB available, swap 0.1 / 4.0 GB
Disk (/): 52%  484.0 / 931.0 GB used  read ${f1(snap.disk_read_mbps)} MB/s, write ${f1(snap.disk_write_mbps)} MB/s
Network: down ${f1(snap.net_down_mbps)} Mbps, up ${f1(snap.net_up_mbps)} Mbps  (since boot: 84.0 GB down, 12.0 GB up)
Temperature: ${Math.round(snap.temp_c)}°C (k10temp)
GPU: n/a  n/a  n/a
Uptime: ${fmtUptime(snap.uptime_sec)}`};
}

function render(s) {
  $("hostName").textContent = s.hostname || "—";
  $("hostMeta").textContent = [s.os_name, s.kernel ? t().kernel(s.kernel) : ""]
    .filter(Boolean).join(" · ") || "—";
  $("uptimeValue").textContent = fmtUptime(s.uptime_sec || 0);

  $("cpuValue").textContent = `${Math.round(s.cpu_pct)}%`;
  setBar("cpuBar", s.cpu_pct);
  $("cpuSub").textContent = [s.cpu_model, t().cores(s.cpu_cores),
    t().load(f2(s.load[0]), f2(s.load[1]), f2(s.load[2]))].filter(Boolean).join(" · ");
  const cores = $("coreBars");
  if (cores.childElementCount !== (s.cpu_per_core || []).length) {
    cores.innerHTML = "";
    (s.cpu_per_core || []).forEach((_, i) => {
      const d = document.createElement("div");
      d.className = "core"; d.title = `cpu${i}`;
      d.innerHTML = "<i></i>";
      cores.appendChild(d);
    });
  }
  [...cores.children].forEach((d, i) => {
    const v = s.cpu_per_core[i] || 0;
    d.firstChild.style.height = `${Math.max(2, Math.min(100, v))}%`;
    d.title = `cpu${i}: ${Math.round(v)}%`;
  });

  $("memValue").textContent = `${Math.round(s.mem.pct)}%`;
  setBar("memBar", s.mem.pct);
  $("memSub").textContent = t().memSub(gb(s.mem.used_mb), gb(s.mem.total_mb),
    gb(s.mem.available_mb), gb(s.mem.cached_mb), gb(s.mem.swap_used_mb), gb(s.mem.swap_total_mb));

  $("diskValue").textContent = `${Math.round(s.disk_pct)}%`;
  setBar("diskBar", s.disk_pct);
  $("diskSub").textContent = t().diskSub(f1(s.disk_used_gb), f1(s.disk_total_gb),
    f1(s.disk_read_mbps), f1(s.disk_write_mbps));

  $("netValue").textContent = t().netValue(f1(s.net_down_mbps), f1(s.net_up_mbps));
  $("netSub").textContent = t().netSub(f1(s.net_rx_bytes / 1e9), f1(s.net_tx_bytes / 1e9));

  if (s.temp_c == null) {
    $("tempValue").textContent = t().tempNa;
    $("tempSub").textContent = t().tempNoSensor;
  } else {
    $("tempValue").textContent = `${Math.round(s.temp_c)}°C`;
    $("tempSub").textContent = s.temp_source ? t().tempSource(s.temp_source) : "";
  }

  if (s.gpu_pct == null && !s.gpu_name) {
    $("gpuValue").textContent = t().gpuNa;
    setBar("gpuBar", 0);
    $("gpuSub").textContent = t().gpuNoSensor;
  } else {
    $("gpuValue").textContent = s.gpu_pct == null ? t().gpuNa : `${Math.round(s.gpu_pct)}%`;
    setBar("gpuBar", s.gpu_pct || 0);
    $("gpuSub").textContent = t().gpuSub(s.gpu_name || "GPU",
      s.gpu_temp_c == null ? "" : `${Math.round(s.gpu_temp_c)}°C`);
  }

  history.push({cpu: s.cpu_pct, mem: s.mem.pct});
  if (history.length > 90) history.shift();
  drawGraph();
}

function drawGraph() {
  const cv = $("graph");
  const ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  const style = getComputedStyle(document.documentElement);
  ctx.strokeStyle = style.getPropertyValue("--line-soft") || "#ddd";
  ctx.lineWidth = 1;
  [0.25, 0.5, 0.75].forEach((f) => {
    ctx.beginPath(); ctx.moveTo(0, H * f); ctx.lineTo(W, H * f); ctx.stroke();
  });
  const line = (key, color) => {
    if (history.length < 2) return;
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath();
    history.forEach((p, i) => {
      const x = W * i / 89;
      const y = H - 4 - (H - 10) * Math.max(0, Math.min(100, p[key])) / 100;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
  };
  line("cpu", style.getPropertyValue("--accent") || "#b7793c");
  line("mem", "#5d9c6e");
}

async function poll(manual) {
  if (paused && !manual) return;
  try {
    const view = DEMO ? demoSnapshot() : await call("get_snapshot");
    if (!view) return;
    render(view.snapshot);
    lastSummary = view.summary || "";
    $("summaryText").value = lastSummary;
    const time = new Date().toLocaleTimeString();
    $("status").textContent = DEMO ? t().demoNote
      : (paused ? t().paused : t().updatedAt(time, settings.refresh_sec));
    if (manual) toast(t().loaded);
  } catch (e) {
    $("status").textContent = t().snapFail(e);
    if (manual) showResult("fail", `${t().failed}: ${e}`);
  }
}

function restartTimer() {
  if (timer) clearInterval(timer);
  timer = setInterval(() => poll(false), Math.max(1, settings.refresh_sec) * 1000);
}

function setPaused(v) {
  paused = v;
  $("pauseBtn").textContent = paused ? t().resume : t().pause;
  $("mPause").textContent = paused ? t().resume : t().pause;
  if (paused) $("status").textContent = t().paused;
  else poll(false);
}

async function copySummary() {
  if (!lastSummary) await poll(true);
  try {
    await navigator.clipboard.writeText(lastSummary);
    toast(t().copied);
    showResult("ok", t().copied);
  } catch {
    // Clipboard API can be blocked; select the text so Ctrl+C works.
    $("summaryText").focus();
    $("summaryText").select();
    toast(t().copyFailed);
    showResult("fail", t().copyFailed);
  }
}

async function saveSettings(announce) {
  if (DEMO) { if (announce) toast(t().settingsSaved); return; }
  try {
    settings = await call("save_settings", {settings});
    if (announce) { showResult("ok", t().settingsSaved); toast(t().settingsSaved); }
  } catch (e) {
    showResult("fail", `${t().failed}: ${e}`);
  }
}

function applyI18n() {
  document.documentElement.lang = settings.lang === "ko" ? "ko" : "en";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const v = t()[el.dataset.i18n];
    if (typeof v === "string") el.textContent = v;
  });
  $("pauseBtn").textContent = paused ? t().resume : t().pause;
  $("mPause").textContent = paused ? t().resume : t().pause;
  $("dataPath").textContent = dataPathStr ? t().dataFile + dataPathStr : "";
}

function applyTheme() {
  document.documentElement.dataset.theme =
    THEMES.includes(settings.theme) ? settings.theme : "caramel";
  drawGraph();
}

function syncRefreshSelects() {
  $("refreshSel").value = String(settings.refresh_sec);
  $("setRefresh").value = String(settings.refresh_sec);
}

async function setRefresh(sec) {
  settings.refresh_sec = Math.max(1, Math.min(30, sec || 1));
  syncRefreshSelects();
  restartTimer();
  await saveSettings(false);
  poll(false);
}

// menus
document.querySelectorAll(".menu-btn").forEach((btn) => {
  btn.onclick = (ev) => {
    ev.stopPropagation();
    const list = $("menu-" + btn.dataset.menu);
    const wasHidden = list.classList.contains("hidden");
    document.querySelectorAll(".menu-list").forEach((m) => m.classList.add("hidden"));
    document.querySelectorAll(".menu-btn").forEach((b) => b.classList.remove("open"));
    if (wasHidden) { list.classList.remove("hidden"); btn.classList.add("open"); }
  };
});
document.addEventListener("click", () => {
  document.querySelectorAll(".menu-list").forEach((m) => m.classList.add("hidden"));
  document.querySelectorAll(".menu-btn").forEach((b) => b.classList.remove("open"));
});

$("mRefresh").onclick = () => poll(true);
$("refreshBtn").onclick = () => poll(true);
$("mCopy").onclick = () => copySummary();
$("copyBtn").onclick = () => copySummary();
$("mClearGraph").onclick = () => { history = []; drawGraph(); };
$("pauseBtn").onclick = () => setPaused(!paused);
$("mPause").onclick = () => setPaused(!paused);
$("refreshSel").onchange = (e) => setRefresh(parseInt(e.target.value, 10));
$("mQuit").onclick = async () => { if (!DEMO) await call("quit"); };
$("resultClose").onclick = () => $("resultBar").classList.add("hidden");

$("mSettings").onclick = () => {
  $("setTheme").value = settings.theme;
  $("setLang").value = settings.lang;
  syncRefreshSelects();
  $("settingsPanel").classList.remove("hidden");
};
$("settingsClose").onclick = async () => {
  settings.theme = $("setTheme").value;
  settings.lang = $("setLang").value;
  applyTheme();
  applyI18n();
  $("settingsPanel").classList.add("hidden");
  await setRefresh(parseInt($("setRefresh").value, 10));
  toast(t().settingsSaved);
};
$("mAbout").onclick = () => $("aboutPanel").classList.remove("hidden");
$("aboutClose").onclick = () => $("aboutPanel").classList.add("hidden");

async function init() {
  for (const name of THEMES) {
    const o = document.createElement("option");
    o.value = name; o.textContent = THEME_LABELS[name];
    $("setTheme").appendChild(o);
  }
  if (!DEMO) {
    try {
      const st = await call("get_state");
      if (st) { settings = st.settings; dataPathStr = st.data_path || ""; }
    } catch (e) {
      showResult("fail", `${t().failed}: ${e}`);
    }
  }
  if (![1, 2, 5, 10].includes(settings.refresh_sec)) settings.refresh_sec = 1;
  applyTheme();
  applyI18n();
  syncRefreshSelects();
  progShow(t().loading, "");
  await poll(false);
  progHide();
  restartTimer();
}

init();
