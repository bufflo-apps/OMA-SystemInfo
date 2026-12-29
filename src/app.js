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
    readOnly:"Read-only + 10-min cache reclaim (opt-in)",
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
    aboutText:"Live system info for Linux, split from the BuffloALL system module: CPU (total and per core), memory and swap, root disk usage and read/write rate, network down/up speed, temperature, GPU and uptime, plus a copyable text summary. Read-only except one opt-in exception: the 10-minute unused-cache reclaim (systemd timer, installed only by button with one admin approval, removable anytime) and the real RAM top 10 by PSS. Temperature comes from hwmon sensors and GPU usage from nvidia-smi or AMD sysfs; where a computer exposes neither (for example many Intel iGPUs), the card honestly shows n/a.",
    snapFail:(e)=>`Could not read system info: ${e}`,
    demoNote:"Demo preview (not connected to the desktop) — numbers are made up",
    paused:"Paused — press Resume to keep watching",
    battery:"Battery",batteryNa:"n/a",batteryNone:"No battery on this computer (desktop)",
    batterySub:(name,status,health,cycles,volts)=>[name,status,health,
      cycles?`${cycles} cycles`:"",volts?`${volts} V`:""].filter(Boolean).join(" · "),
    detailTitle:"Mounts · Sensors · SMART",searchPh:"Search mounts, sensors, disks…",
    mountsTitle:"Mounts (statvfs)",sensorsTitle:"Sensors",thMount:"Mount",thDevice:"Device",
    thType:"Type",thUsed:"Used",thAvail:"Available",
    mountUsed:(used,total)=>`${used} / ${total} GB`,mountAvail:(a)=>`${a} GB`,
    roTag:"read-only",noMounts:"No mounts match",noSensors:"No sensors exposed on this computer",
    smartCheck:"Check SMART",smartChecking:"Checking SMART…",smartDone:"SMART check finished",
    smartHint:"Press “Check SMART” — it runs smartctl once (read-only, no password). Disks that cannot be read show n/a with the reason.",
    smartLine:(dev,model,health,temp,hours,note)=>[`${dev}${model?` ${model}`:""}: ${health}`,
      temp?`${temp}°C`:"",hours?`${hours} h on`:"",note||""].filter(Boolean).join(" · "),
    exportTxt:"Export summary (.txt)",exportJson:"Export snapshot (.json)",
    exportCsv:"Export history (.csv)",exported:(path)=>`Exported: ${path}`,
    exportFail:(e)=>`Export failed: ${e}`,exporting:"Exporting…",
    alertsOn:"Threshold alerts (desktop notification, off by default)",
    diskShort:"Disk",batteryLow:"Battery low %",
    alertTitle:"OMA-SystemInfo alert",
    alertCpu:(v,th)=>`CPU ${v}% (threshold ${th}%)`,
    alertMem:(v,th)=>`Memory ${v}% (threshold ${th}%)`,
    alertTemp:(v,th)=>`Temperature ${v}°C (threshold ${th}°C)`,
    alertDisk:(v,th)=>`Disk (/) ${v}% (threshold ${th}%)`,
    alertBattery:(v,th)=>`Battery ${v}% and discharging (threshold ${th}%)`,
    alertSmart:(dev)=>`SMART health FAILED: ${dev}`,
    hiddenPaused:"Window hidden — polling stopped",
    updatedAt:(time,sec)=>`Updated ${time} · every ${sec}s`},
  ko:{menuFile:"파일",menuEdit:"편집",menuTools:"도구",menuHelp:"도움말",
    refreshNow:"지금 새로고침",quit:"종료",copySummary:"요약 복사",clearGraph:"그래프 지우기",
    pause:"일시정지",resume:"계속 보기",settings:"설정",about:"정보",close:"닫기",
    readOnly:"읽기 전용 + 10분마다 캐시 회수 (켜야 실행)",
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
    aboutText:"BuffloALL 시스템 모듈에서 분리한 리눅스 실시간 시스템 정보예요: CPU(전체·코어별), 메모리와 스왑, 루트 디스크 사용량과 읽기/쓰기 속도, 네트워크 다운/업 속도, 온도, GPU, 켜진 시간, 그리고 복사 가능한 텍스트 요약을 보여줘요. 읽기 전용이되 한 가지만 예외예요: 10분마다 안 쓰는 캐시 회수(systemd 타이머, 버튼으로 켜고 한 번만 관리자 승인, 언제든 제거)와 PSS 기준 실제 RAM Top 10이에요. 온도는 hwmon 센서, GPU 사용률은 nvidia-smi나 AMD sysfs에서 가져오며, 둘 다 없는 컴퓨터(예: 많은 인텔 내장 그래픽)에서는 정직하게 n/a로 표시해요.",
    snapFail:(e)=>`시스템 정보를 읽지 못했어요: ${e}`,
    demoNote:"데모 미리보기 (데스크톱과 연결 안 됨) — 숫자는 가짜예요",
    paused:"일시정지 — 계속 보기를 누르면 다시 봐요",
    battery:"배터리",batteryNa:"n/a",batteryNone:"이 컴퓨터에는 배터리가 없어요 (데스크톱)",
    batterySub:(name,status,health,cycles,volts)=>[name,status,health,
      cycles?`충전 ${cycles}회`:"",volts?`${volts} V`:""].filter(Boolean).join(" · "),
    detailTitle:"마운트 · 센서 · SMART",searchPh:"마운트·센서·디스크 검색…",
    mountsTitle:"마운트 (statvfs)",sensorsTitle:"센서",thMount:"마운트",thDevice:"장치",
    thType:"종류",thUsed:"사용",thAvail:"사용 가능",
    mountUsed:(used,total)=>`${used} / ${total} GB`,mountAvail:(a)=>`${a} GB`,
    roTag:"읽기 전용",noMounts:"맞는 마운트가 없어요",noSensors:"이 컴퓨터에는 센서가 노출돼 있지 않아요",
    smartCheck:"SMART 확인",smartChecking:"SMART 확인 중…",smartDone:"SMART 확인이 끝났어요",
    smartHint:"“SMART 확인”을 누르면 smartctl을 한 번 실행해요 (읽기 전용, 비밀번호 없음). 읽을 수 없는 디스크는 이유와 함께 n/a로 나와요.",
    smartLine:(dev,model,health,temp,hours,note)=>[`${dev}${model?` ${model}`:""}: ${health}`,
      temp?`${temp}°C`:"",hours?`켜진 ${hours}시간`:"",note||""].filter(Boolean).join(" · "),
    exportTxt:"요약 내보내기 (.txt)",exportJson:"스냅샷 내보내기 (.json)",
    exportCsv:"기록 내보내기 (.csv)",exported:(path)=>`내보냈어요: ${path}`,
    exportFail:(e)=>`내보내기에 실패했어요: ${e}`,exporting:"내보내는 중…",
    alertsOn:"임계값 알림 (데스크톱 알림, 기본 꺼짐)",
    diskShort:"디스크",batteryLow:"배터리 부족 %",
    alertTitle:"OMA-SystemInfo 알림",
    alertCpu:(v,th)=>`CPU ${v}% (기준 ${th}%)`,
    alertMem:(v,th)=>`메모리 ${v}% (기준 ${th}%)`,
    alertTemp:(v,th)=>`온도 ${v}°C (기준 ${th}°C)`,
    alertDisk:(v,th)=>`디스크 (/) ${v}% (기준 ${th}%)`,
    alertBattery:(v,th)=>`배터리 ${v}% 방전 중 (기준 ${th}%)`,
    alertSmart:(dev)=>`SMART 상태 FAILED: ${dev}`,
    hiddenPaused:"창이 숨겨져 폴링을 멈췄어요",
    updatedAt:(time,sec)=>`${time} 갱신 · ${sec}초마다`}
};

let settings = {theme:"caramel",lang:"en",refresh_sec:1,alerts_enabled:false,
  cpu_alert_pct:90,mem_alert_pct:90,temp_alert_c:85,disk_alert_pct:90,battery_alert_pct:20};
let dataPathStr = "";
let paused = false;
let timer = null;
let history = [];          // [{cpu, mem}] recent readings, max 90
let lastSummary = "";
let demoTick = 0;
let lastSnapshot = null;
let lastSmart = null;
let alertLast = {};   // kind -> timestamp ms (5 min cooldown each)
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
    uptime_sec: 2 * 86400 + 5 * 3600 + demoTick * settings.refresh_sec,
    mounts: [
      {device:"/dev/nvme0n1p2",mountpoint:"/",fstype:"ext4",total_gb:931,used_gb:484,avail_gb:402,pct:52,readonly:false},
      {device:"/dev/sda1",mountpoint:"/media/data",fstype:"exfat",total_gb:1863,used_gb:1200,avail_gb:663,pct:64,readonly:false},
      {device:"tmpfs",mountpoint:"/run/user/1000",fstype:"tmpfs",total_gb:16,used_gb:0.1,avail_gb:15.9,pct:1,readonly:false}],
    batteries: [{name:"BAT0",capacity_pct:73,status:"Discharging",health:"Good",
      cycle_count:212,voltage_v:11.4,model:"LGC"}],
    sensors: [
      {chip:"k10temp",kind:"temperature",label:"Tctl",value:57+wave*9,unit:"°C"},
      {chip:"nvme",kind:"temperature",label:"Composite",value:41,unit:"°C"},
      {chip:"nct6798",kind:"fan",label:"fan1",value:1120,unit:"RPM"},
      {chip:"nct6798",kind:"voltage",label:"+12V",value:12.1,unit:"V"}]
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
Battery BAT0: 73% Discharging Good
Mount / (/dev/nvme0n1p2 ext4): 52%  484.0 / 931.0 GB used, 402.0 GB available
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

  const bat = (s.batteries || [])[0];
  if (!bat || bat.capacity_pct == null) {
    $("batteryValue").textContent = t().batteryNa;
    setBar("batteryBar", 0);
    $("batterySub").textContent = bat
      ? t().batterySub(bat.name, bat.status, bat.health, bat.cycle_count,
          bat.voltage_v == null ? "" : f1(bat.voltage_v))
      : t().batteryNone;
  } else {
    $("batteryValue").textContent = `${Math.round(bat.capacity_pct)}%`;
    setBar("batteryBar", bat.capacity_pct);
    $("batterySub").textContent = t().batterySub(bat.name, bat.status, bat.health,
      bat.cycle_count, bat.voltage_v == null ? "" : f1(bat.voltage_v)) +
      ((s.batteries || []).length > 1 ? ` (+${s.batteries.length - 1})` : "");
  }
  renderDetail(s);
  checkAlerts(s);

  history.push({ts: s.ts, cpu: s.cpu_pct, mem: s.mem.pct, disk: s.disk_pct,
    temp: s.temp_c, net_down: s.net_down_mbps, net_up: s.net_up_mbps,
    battery: bat ? bat.capacity_pct : null});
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

function detailQuery() {
  return ($("detailSearch").value || "").trim().toLowerCase();
}
function matches(q, text) { return !q || text.toLowerCase().includes(q); }

function renderDetail(s) {
  const q = detailQuery();
  const body = $("mountBody");
  body.innerHTML = "";
  const mounts = (s.mounts || []).filter((m) =>
    matches(q, `${m.mountpoint} ${m.device} ${m.fstype}`));
  if (!mounts.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6; td.textContent = t().noMounts;
    tr.appendChild(td); body.appendChild(tr);
  }
  for (const m of mounts) {
    const tr = document.createElement("tr");
    if (m.pct >= 90) tr.className = "hot";
    const cells = [
      m.mountpoint + (m.readonly ? ` (${t().roTag})` : ""),
      m.device, m.fstype,
      t().mountUsed(f1(m.used_gb), f1(m.total_gb)),
      t().mountAvail(f1(m.avail_gb)),
      `${Math.round(m.pct)}%`];
    for (const c of cells) {
      const td = document.createElement("td");
      td.textContent = c; td.title = c;
      tr.appendChild(td);
    }
    body.appendChild(tr);
  }
  const list = $("sensorList");
  list.innerHTML = "";
  const sensors = (s.sensors || []).filter((r) =>
    matches(q, `${r.chip} ${r.label} ${r.kind}`));
  if (!sensors.length) {
    const sp = document.createElement("span");
    sp.className = "hint"; sp.textContent = t().noSensors;
    list.appendChild(sp);
  }
  for (const r of sensors) {
    const sp = document.createElement("span");
    sp.className = "chip" + (r.kind === "temperature" && r.value >= settings.temp_alert_c ? " bad" : "");
    const v = r.kind === "voltage" ? f2(r.value) : Math.round(r.value);
    sp.textContent = `${r.chip}/${r.label}: ${v}${r.unit}`;
    list.appendChild(sp);
  }
  if (lastSmart) renderSmart();
}

function renderSmart() {
  const q = detailQuery();
  const list = $("smartList");
  list.innerHTML = "";
  const rows = (lastSmart || []).filter((r) =>
    matches(q, `${r.device} ${r.model} ${r.health}`));
  if (!rows.length) {
    const sp = document.createElement("span");
    sp.className = "hint"; sp.textContent = t().smartHint;
    list.appendChild(sp);
    return;
  }
  for (const r of rows) {
    const sp = document.createElement("span");
    sp.className = "chip " + (r.health === "PASSED" ? "good"
      : (r.health === "FAILED" ? "bad" : ""));
    sp.textContent = t().smartLine(r.device, r.model, r.health,
      r.temp_c == null ? "" : Math.round(r.temp_c),
      r.power_on_hours == null ? "" : r.power_on_hours, r.note);
    list.appendChild(sp);
  }
}

async function checkSmart() {
  progShow(t().smartChecking, "smartctl");
  try {
    if (DEMO) {
      lastSmart = [
        {device:"/dev/nvme0n1",model:"WD Black SN850",health:"PASSED",temp_c:41,power_on_hours:1234,note:""},
        {device:"/dev/sda",model:"Samsung SSD 870",health:"PASSED",temp_c:36,power_on_hours:12345,note:""}];
    } else {
      lastSmart = await call("get_smart");
    }
    renderSmart();
    toast(t().smartDone);
    showResult("ok", t().smartDone);
    const failed = (lastSmart || []).find((r) => r.health === "FAILED");
    if (failed) fireAlert("smart", t().alertSmart(failed.device), true);
  } catch (e) {
    showResult("fail", `${t().failed}: ${e}`);
  } finally {
    progHide();
  }
}

// --- threshold alerts (opt-in, 5-minute cooldown per kind) ---
function fireAlert(kind, message, force) {
  if (!settings.alerts_enabled && !force) return;
  const now = Date.now();
  if (!force && alertLast[kind] && now - alertLast[kind] < 5 * 60 * 1000) return;
  alertLast[kind] = now;
  showResult("warn", message);
  toast(message);
  if (settings.alerts_enabled && !DEMO) {
    call("notify", {title: t().alertTitle, body: message}).catch(() => {});
  }
}
function checkAlerts(s) {
  if (!settings.alerts_enabled) return;
  if (s.cpu_pct >= settings.cpu_alert_pct)
    fireAlert("cpu", t().alertCpu(Math.round(s.cpu_pct), settings.cpu_alert_pct));
  if (s.mem.pct >= settings.mem_alert_pct)
    fireAlert("mem", t().alertMem(Math.round(s.mem.pct), settings.mem_alert_pct));
  if (s.temp_c != null && s.temp_c >= settings.temp_alert_c)
    fireAlert("temp", t().alertTemp(Math.round(s.temp_c), settings.temp_alert_c));
  if (s.disk_pct >= settings.disk_alert_pct)
    fireAlert("disk", t().alertDisk(Math.round(s.disk_pct), settings.disk_alert_pct));
  const bat = (s.batteries || [])[0];
  if (bat && bat.capacity_pct != null
      && bat.capacity_pct <= settings.battery_alert_pct
      && /discharging/i.test(bat.status || ""))
    fireAlert("battery", t().alertBattery(Math.round(bat.capacity_pct), settings.battery_alert_pct));
}

// --- export to Downloads (txt summary / json snapshot / csv history) ---
function exportStem() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `omasysteminfo-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}
async function exportData(kind) {
  if (!lastSnapshot) await poll(true);
  let ext, content;
  if (kind === "json") {
    ext = "json";
    content = JSON.stringify({snapshot: lastSnapshot, smart: lastSmart,
      summary: lastSummary}, null, 2);
  } else if (kind === "csv") {
    ext = "csv";
    const rows = ["ts,cpu_pct,mem_pct,disk_pct,temp_c,net_down_mbps,net_up_mbps,battery_pct"];
    for (const h of history) {
      rows.push([h.ts, f1(h.cpu), f1(h.mem), f1(h.disk),
        h.temp == null ? "" : f1(h.temp), f1(h.net_down), f1(h.net_up),
        h.battery == null ? "" : Math.round(h.battery)].join(","));
    }
    content = rows.join("\n") + "\n";
  } else {
    ext = "txt";
    content = lastSummary + "\n";
    if (lastSmart && lastSmart.length) {
      content += lastSmart.map((r) => "SMART " + t().smartLine(r.device, r.model,
        r.health, r.temp_c == null ? "" : Math.round(r.temp_c),
        r.power_on_hours == null ? "" : r.power_on_hours, r.note)).join("\n") + "\n";
    }
  }
  progShow(t().exporting, `${exportStem()}.${ext}`);
  try {
    if (DEMO) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([content], {type: "text/plain"}));
      a.download = `${exportStem()}.${ext}`;
      a.click();
      URL.revokeObjectURL(a.href);
      showResult("ok", t().exported(a.download));
      toast(t().exported(a.download));
    } else {
      const path = await call("export_file",
        {stem: exportStem(), ext, content});
      showResult("ok", t().exported(path));
      toast(t().exported(path));
    }
  } catch (e) {
    showResult("fail", t().exportFail(e));
  } finally {
    progHide();
  }
}

async function poll(manual) {
  if (paused && !manual) return;
  if (document.hidden && !manual) return;   // polling stops while hidden
  try {
    const view = DEMO ? demoSnapshot() : await call("get_snapshot");
    if (!view) return;
    lastSnapshot = view.snapshot;
    render(view.snapshot);
    refreshRam(manual);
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
  timer = null;
  if (document.hidden) return;   // no polling while the window is hidden
  timer = setInterval(() => poll(false), Math.max(1, settings.refresh_sec) * 1000);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (timer) clearInterval(timer);
    timer = null;
    $("status").textContent = t().hiddenPaused;
  } else {
    restartTimer();
    if (!paused) poll(false);
  }
});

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
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    const v = t()[el.dataset.i18nPh];
    if (typeof v === "string") el.placeholder = v;
  });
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
$("smartBtn").onclick = () => checkSmart();
$("detailSearch").oninput = () => { if (lastSnapshot) renderDetail(lastSnapshot); };
$("exportTxtBtn").onclick = () => exportData("txt");
$("exportJsonBtn").onclick = () => exportData("json");
$("exportCsvBtn").onclick = () => exportData("csv");
$("mExportTxt").onclick = () => exportData("txt");
$("mExportJson").onclick = () => exportData("json");
$("mExportCsv").onclick = () => exportData("csv");
$("resultClose").onclick = () => $("resultBar").classList.add("hidden");

$("mSettings").onclick = () => {
  $("setTheme").value = settings.theme;
  $("setLang").value = settings.lang;
  $("setAlerts").checked = !!settings.alerts_enabled;
  $("setCpuAlert").value = settings.cpu_alert_pct;
  $("setMemAlert").value = settings.mem_alert_pct;
  $("setTempAlert").value = settings.temp_alert_c;
  $("setDiskAlert").value = settings.disk_alert_pct;
  $("setBatteryAlert").value = settings.battery_alert_pct;
  syncRefreshSelects();
  $("settingsPanel").classList.remove("hidden");
};
$("settingsClose").onclick = async () => {
  settings.theme = $("setTheme").value;
  settings.lang = $("setLang").value;
  settings.alerts_enabled = $("setAlerts").checked;
  settings.cpu_alert_pct = parseFloat($("setCpuAlert").value) || 90;
  settings.mem_alert_pct = parseFloat($("setMemAlert").value) || 90;
  settings.temp_alert_c = parseFloat($("setTempAlert").value) || 85;
  settings.disk_alert_pct = parseFloat($("setDiskAlert").value) || 90;
  settings.battery_alert_pct = parseFloat($("setBatteryAlert").value) || 20;
  alertLast = {};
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


// ---------- 실제 RAM 사용량 Top 10 (PSS) + 안 쓰는 캐시 회수 10분마다 ----------
const RAM_T = {
  en: {
    title: "Real RAM usage Top 10 (PSS)",
    note: "PSS splits shared pages between processes, so this is the RAM each app actually holds (RSS sums double-count shared libraries). Grouped by executable.",
    now: "Reclaim now",
    turnOn: "Reclaim every 10 min: turn on",
    turnOff: "Reclaim every 10 min: turn off (remove)",
    statusOn: "Auto reclaim ON — every 10 minutes (systemd timer, runs even when this app is closed)",
    statusOff: "Auto reclaim OFF — turn it on and approve once; after that it runs every 10 minutes without asking again",
    last: "last", next: "next",
    confirmOn: "Install the 10-minute auto reclaim? It runs sync + drop_caches=3 now and every 10 minutes (systemd timer). One admin approval window will appear; no password is stored. You can remove it here anytime.",
    confirmOff: "Remove the 10-minute auto reclaim timer completely?",
    procs: (n) => `${n} process${n > 1 ? "es" : ""}`,
    summary: (used, total, avail, cache) =>
      `Used ${used} / ${total} · available ${avail} · cache ${cache}`,
    fallback: (n) => n > 0
      ? `${n} process(es) could not be read via smaps (owned by another user), so RSS was used for those instead of PSS.`
      : "All processes measured by PSS.",
    empty: "No process RAM measured yet.",
  },
  ko: {
    title: "실제 RAM 사용량 Top 10 (PSS 기준)",
    note: "PSS는 공유 페이지를 프로세스끼리 나눠 센 실제 점유량이에요 (RSS를 더하면 공유 라이브러리가 중복 계산돼요). 실행파일 단위로 묶었습니다.",
    now: "지금 회수",
    turnOn: "10분마다 자동 회수 켜기",
    turnOff: "10분마다 자동 회수 끄기 (제거)",
    statusOn: "자동 회수 켜짐 — 10분마다 실행 (systemd 타이머, 앱을 닫아도 돕니다)",
    statusOff: "자동 회수 꺼짐 — 켜고 한 번만 승인하면 이후 10분마다 묻지 않고 실행돼요",
    last: "마지막", next: "다음",
    confirmOn: "10분마다 자동 회수를 설치할까요? 지금 한 번, 이후 10분마다 sync + drop_caches=3 을 실행합니다 (systemd 타이머). 관리자 승인 창이 한 번 뜨고, 비밀번호는 저장하지 않아요. 여기서 언제든 제거할 수 있어요.",
    confirmOff: "10분마다 자동 회수 타이머를 완전히 제거할까요?",
    procs: (n) => `프로세스 ${n}개`,
    summary: (used, total, avail, cache) =>
      `사용 ${used} / ${total} · 사용 가능 ${avail} · 캐시 ${cache}`,
    fallback: (n) => n > 0
      ? `프로세스 ${n}개는 smaps를 읽을 수 없어(다른 사용자 소유) PSS 대신 RSS로 계산했어요.`
      : "전부 PSS로 측정했어요.",
    empty: "아직 측정된 프로세스 RAM이 없어요.",
  },
};
const rt = () => RAM_T[settings.lang === "ko" ? "ko" : "en"];
let ramAt = 0;
let reclaimSt = null;
const fmtRamMB = (mb) => mb >= 1024 ? (mb / 1024).toFixed(2) + " GB" : Math.round(mb) + " MB";

function renderRamLabels() {
  if (!$("ramTitle")) return;
  $("ramTitle").textContent = rt().title;
  $("ramNote").textContent = rt().note;
  $("reclaimNowBtn").textContent = rt().now;
  $("reclaimToggleBtn").textContent =
    reclaimSt && reclaimSt.installed ? rt().turnOff : rt().turnOn;
  if (reclaimSt) {
    let s = reclaimSt.installed && reclaimSt.enabled ? rt().statusOn : rt().statusOff;
    if (reclaimSt.last_trigger) s += ` · ${rt().last}: ${reclaimSt.last_trigger}`;
    if (reclaimSt.next_elapse) s += ` · ${rt().next}: ${reclaimSt.next_elapse}`;
    if (reclaimSt.detail) s += ` · ${reclaimSt.detail}`;
    $("reclaimStatus").textContent = s;
  }
}
function renderRamTop(top) {
  const list = $("ramTopList");
  if (!list || !top) return;
  list.textContent = "";
  const sum = document.createElement("p");
  sum.className = "ramSummary";
  sum.textContent = rt().summary(fmtRamMB(top.used_mb), fmtRamMB(top.total_mb),
    fmtRamMB(top.available_mb), fmtRamMB(top.cached_mb));
  list.appendChild(sum);
  if (!top.entries || !top.entries.length) {
    const e = document.createElement("div");
    e.className = "ramEmpty"; e.textContent = rt().empty;
    list.appendChild(e);
  }
  const max = top.entries && top.entries.length ? top.entries[0].pss_mb : 1;
  (top.entries || []).forEach((e, i) => {
    const row = document.createElement("div");
    row.className = "ramRow";
    const rank = document.createElement("span"); rank.className = "ramRank";
    rank.textContent = String(i + 1);
    const name = document.createElement("span"); name.className = "ramName";
    name.textContent = e.name; name.title = e.exe || e.name;
    const cnt = document.createElement("span"); cnt.className = "ramCount";
    cnt.textContent = rt().procs(e.count);
    const track = document.createElement("div"); track.className = "ramTrack";
    const fill = document.createElement("div"); fill.className = "ramFill";
    fill.style.width = Math.max(1, Math.min(100, e.pss_mb / max * 100)) + "%";
    track.appendChild(fill);
    const val = document.createElement("b"); val.className = "ramVal";
    val.textContent = `${fmtRamMB(e.pss_mb)} · ${e.pct_total.toFixed(1)}%`;
    val.title = `PSS ${fmtRamMB(e.pss_mb)} / RSS ${fmtRamMB(e.rss_mb)}`;
    row.append(rank, name, cnt, track, val);
    list.appendChild(row);
  });
  $("ramFallback").textContent = rt().fallback(top.fallback_processes || 0);
}
async function refreshRam(force) {
  if (!$("ramTitle")) return;
  renderRamLabels();
  if (!force && Date.now() - ramAt < 5000) return;
  ramAt = Date.now();
  try {
    const top = await call("get_ram_top10");
    if (top) renderRamTop(top);
  } catch (e) { $("ramFallback").textContent = String(e); }
}
async function refreshReclaim() {
  try {
    const st = await call("get_reclaim_status");
    if (st) { reclaimSt = st; renderRamLabels(); }
  } catch (e) { /* 상태 조회 실패는 화면을 막지 않는다 */ }
}
async function reclaimAction(cmd) {
  progShow(rt().title, cmd === "reclaim_now_cmd" ? rt().now : "");
  try {
    const msg = await call(cmd);
    if (msg) toast(msg);
  } catch (e) { toast(String(e)); }
  finally { progHide(); }
  await refreshReclaim();
  await refreshRam(true);
}
if ($("reclaimNowBtn")) {
  $("reclaimNowBtn").addEventListener("click", () => reclaimAction("reclaim_now_cmd"));
  $("reclaimToggleBtn").addEventListener("click", async () => {
    const on = reclaimSt && reclaimSt.installed;
    if (!(await (async (m) => window.confirm(m))(on ? rt().confirmOff : rt().confirmOn))) return;
    reclaimAction(on ? "reclaim_remove_cmd" : "reclaim_install_cmd");
  });
  refreshReclaim();
}
