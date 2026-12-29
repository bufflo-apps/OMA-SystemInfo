//! OMA-SystemInfo core: live CPU / memory / disk / network /
//! temperature / GPU / uptime, split from the BuffloALL v11 system
//! module (`crates/system-core`). The parsers and the sampler's
//! measurement rules are the original ones; the process list and
//! every action (kill, disable, block, nice) is left out on
//! purpose. v5 adds one explicit exception the user asked for:
//! unused-cache reclaim every 10 minutes (systemd timer, installed
//! only by button + one pkexec approval, removable) and the real
//! RAM top 10 by PSS. Everything else still only reads and shows. Values that
//! cannot be measured on this machine stay `None` and the UI says
//! "not available" instead of inventing a number.
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::time::{Instant, SystemTime, UNIX_EPOCH};

// ---------- child process environment (same fix as BuffloALL v8) ----------
// This app usually runs as an AppImage. Its environment (APPDIR,
// LD_LIBRARY_PATH=/tmp/.mount_..., WEBKIT_EXEC_PATH into the mount,
// ...) must not leak into the few read-only tools it runs
// (nvidia-smi, smartctl, notify-send).

pub const CHILD_ENV_REMOVE: &[&str] = &[
    "APPDIR", "APPIMAGE", "ARGV0", "OWD", "LD_PRELOAD",
    "WEBKIT_EXEC_PATH", "GTK_PATH", "GTK_EXE_PREFIX",
    "GDK_PIXBUF_MODULEDIR", "GDK_PIXBUF_MODULE_FILE", "GIO_MODULE_DIR",
    "GSETTINGS_SCHEMA_DIR", "GST_PLUGIN_PATH", "GST_PLUGIN_SYSTEM_PATH",
];

pub const CHILD_ENV_FILTER_LISTS: &[&str] = &["LD_LIBRARY_PATH", "PATH", "XDG_DATA_DIRS"];

fn is_appimage_mount_entry(entry: &str) -> bool {
    entry.starts_with("/tmp/.mount_")
}

/// Pure cleaning step, unit-tested (original BuffloALL logic).
pub fn clean_child_env<I>(vars: I) -> Vec<(String, String)>
where
    I: IntoIterator<Item = (String, String)>,
{
    let mut out = Vec::new();
    for (key, value) in vars {
        if CHILD_ENV_REMOVE.contains(&key.as_str()) {
            continue;
        }
        if CHILD_ENV_FILTER_LISTS.contains(&key.as_str()) {
            let kept: Vec<&str> = value
                .split(':')
                .filter(|e| !e.is_empty() && !is_appimage_mount_entry(e))
                .collect();
            if kept.is_empty() {
                if key == "PATH" {
                    out.push((key, "/usr/local/bin:/usr/bin:/bin".to_string()));
                }
                continue;
            }
            out.push((key, kept.join(":")));
            continue;
        }
        out.push((key, value));
    }
    out
}

pub fn find_webkit_exec_path() -> Option<PathBuf> {
    let mut candidates: Vec<PathBuf> = [
        "/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1",
        "/usr/lib/aarch64-linux-gnu/webkit2gtk-4.1",
        "/usr/lib/arm-linux-gnueabihf/webkit2gtk-4.1",
        "/usr/lib64/webkit2gtk-4.1",
        "/usr/lib/webkit2gtk-4.1",
        "/usr/libexec/webkit2gtk-4.1",
    ]
    .iter()
    .map(PathBuf::from)
    .collect();
    if let Ok(entries) = std::fs::read_dir("/usr/lib") {
        for entry in entries.flatten() {
            candidates.push(entry.path().join("webkit2gtk-4.1"));
        }
    }
    candidates
        .into_iter()
        .find(|dir| dir.join("WebKitNetworkProcess").is_file())
}

pub fn child_env() -> Vec<(String, String)> {
    let vars = std::env::vars_os().map(|(k, v)| {
        (k.to_string_lossy().into_owned(), v.to_string_lossy().into_owned())
    });
    let mut env = clean_child_env(vars);
    if let Some(dir) = find_webkit_exec_path() {
        env.push(("WEBKIT_EXEC_PATH".to_string(), dir.to_string_lossy().into_owned()));
    }
    env
}

pub fn apply_child_env(cmd: &mut std::process::Command) {
    cmd.env_clear();
    for (key, value) in child_env() {
        cmd.env(key, value);
    }
}

pub mod memory;
pub use memory::*;

pub fn now_ts() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

// ---------- settings ----------
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Settings {
    pub theme: String,
    pub lang: String,
    /// Seconds between readings while the window is open (1..=30).
    #[serde(default = "default_refresh")]
    pub refresh_sec: u64,
    /// Threshold alerts. Off by default: nothing notifies on its
    /// own until the user turns this on in Settings.
    #[serde(default)]
    pub alerts_enabled: bool,
    #[serde(default = "default_cpu_alert")]
    pub cpu_alert_pct: f64,
    #[serde(default = "default_mem_alert")]
    pub mem_alert_pct: f64,
    #[serde(default = "default_temp_alert")]
    pub temp_alert_c: f64,
    #[serde(default = "default_disk_alert")]
    pub disk_alert_pct: f64,
    #[serde(default = "default_battery_alert")]
    pub battery_alert_pct: f64,
}
fn default_cpu_alert() -> f64 { 90.0 }
fn default_mem_alert() -> f64 { 90.0 }
fn default_temp_alert() -> f64 { 85.0 }
fn default_disk_alert() -> f64 { 90.0 }
fn default_battery_alert() -> f64 { 20.0 }

fn default_refresh() -> u64 {
    1
}

impl Default for Settings {
    fn default() -> Self {
        Self { theme: "caramel".into(), lang: "en".into(), refresh_sec: 1, alerts_enabled: false,
            cpu_alert_pct: 90.0, mem_alert_pct: 90.0, temp_alert_c: 85.0,
            disk_alert_pct: 90.0, battery_alert_pct: 20.0 }
    }
}

impl Settings {
    /// Clamp anything a hand-edited settings file may contain.
    pub fn normalized(mut self) -> Self {
        if self.lang != "ko" {
            self.lang = "en".into();
        }
        if self.theme.is_empty() {
            self.theme = "caramel".into();
        }
        self.refresh_sec = self.refresh_sec.clamp(1, 30);
        self.cpu_alert_pct = self.cpu_alert_pct.clamp(50.0, 100.0);
        self.mem_alert_pct = self.mem_alert_pct.clamp(50.0, 100.0);
        self.temp_alert_c = self.temp_alert_c.clamp(40.0, 120.0);
        self.disk_alert_pct = self.disk_alert_pct.clamp(50.0, 100.0);
        self.battery_alert_pct = self.battery_alert_pct.clamp(5.0, 95.0);
        self
    }
}

// ---------- data ----------
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct MemInfo {
    pub total_mb: f64,
    pub used_mb: f64,
    pub available_mb: f64,
    pub cached_mb: f64,
    pub buffers_mb: f64,
    pub swap_total_mb: f64,
    pub swap_used_mb: f64,
    pub pct: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct MountInfo {
    pub device: String,
    pub mountpoint: String,
    pub fstype: String,
    pub total_gb: f64,
    pub used_gb: f64,
    pub avail_gb: f64,
    pub pct: f64,
    pub readonly: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct BatteryInfo {
    pub name: String,
    pub capacity_pct: Option<f64>,
    pub status: String,
    pub health: String,
    pub cycle_count: Option<u64>,
    pub voltage_v: Option<f64>,
    pub model: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct SensorReading {
    pub chip: String,
    /// "temperature" | "fan" | "voltage"
    pub kind: String,
    pub label: String,
    pub value: f64,
    pub unit: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct SmartInfo {
    pub device: String,
    pub model: String,
    /// "PASSED" / "FAILED" / "n/a" — never guessed.
    pub health: String,
    pub temp_c: Option<f64>,
    pub power_on_hours: Option<u64>,
    pub note: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct Snapshot {
    pub ts: i64,
    pub hostname: String,
    pub os_name: String,
    pub kernel: String,
    pub cpu_model: String,
    pub cpu_cores: usize,
    pub cpu_pct: f64,
    /// Per-core % in cpu0, cpu1, ... order (empty when unreadable).
    pub cpu_per_core: Vec<f64>,
    pub load: [f64; 3],
    pub mem: MemInfo,
    pub disk_pct: f64,
    pub disk_total_gb: f64,
    pub disk_used_gb: f64,
    /// Whole-disk read/write rate, MB/s (sectors from /proc/diskstats).
    pub disk_read_mbps: f64,
    pub disk_write_mbps: f64,
    /// Network rate, Mbps (loopback excluded, original rule).
    pub net_down_mbps: f64,
    pub net_up_mbps: f64,
    /// Totals since boot, bytes (loopback excluded).
    pub net_rx_bytes: u64,
    pub net_tx_bytes: u64,
    pub temp_c: Option<f64>,
    pub temp_source: Option<String>,
    pub gpu_pct: Option<f64>,
    pub gpu_name: Option<String>,
    pub gpu_temp_c: Option<f64>,
    pub uptime_sec: u64,
    pub mounts: Vec<MountInfo>,
    pub batteries: Vec<BatteryInfo>,
    pub sensors: Vec<SensorReading>,
}

// ---------- /proc parsing (pure functions, original) ----------
#[derive(Debug, Clone, Copy, Default, PartialEq)]
pub struct CpuTimes {
    pub total: u64,
    pub idle: u64,
}

pub fn parse_cpu_stat(text: &str) -> Option<CpuTimes> {
    parse_cpu_lines(text).into_iter().next().map(|(_, t)| t)
}

/// All `cpu` / `cpuN` lines: ("cpu", times), ("cpu0", times), ...
pub fn parse_cpu_lines(text: &str) -> Vec<(String, CpuTimes)> {
    let mut out = Vec::new();
    for line in text.lines() {
        let mut it = line.split_whitespace();
        let Some(name) = it.next() else { continue };
        if name != "cpu" && !(name.starts_with("cpu") && name[3..].chars().all(|c| c.is_ascii_digit()) && name.len() > 3) {
            continue;
        }
        let v: Vec<u64> = it.filter_map(|s| s.parse().ok()).collect();
        if v.len() < 5 {
            continue;
        }
        let total: u64 = v.iter().sum();
        let idle = v[3] + v[4]; // idle + iowait
        out.push((name.to_string(), CpuTimes { total, idle }));
    }
    out
}

pub fn cpu_percent(prev: CpuTimes, cur: CpuTimes) -> f64 {
    let dt = cur.total.saturating_sub(prev.total);
    if dt == 0 {
        return 0.0;
    }
    let di = cur.idle.saturating_sub(prev.idle);
    (100.0 * (1.0 - di as f64 / dt as f64)).clamp(0.0, 100.0)
}

/// /proc/meminfo full parse. Used = total - MemAvailable (original).
pub fn parse_meminfo_full(text: &str) -> MemInfo {
    let mut m = MemInfo::default();
    let mut swap_free = 0f64;
    for line in text.lines() {
        let mut it = line.split_whitespace();
        let kb = |it: &mut std::str::SplitWhitespace| {
            it.next().and_then(|v| v.parse::<f64>().ok()).unwrap_or(0.0) / 1024.0
        };
        match it.next() {
            Some("MemTotal:") => m.total_mb = kb(&mut it),
            Some("MemAvailable:") => m.available_mb = kb(&mut it),
            Some("Cached:") => m.cached_mb = kb(&mut it),
            Some("Buffers:") => m.buffers_mb = kb(&mut it),
            Some("SwapTotal:") => m.swap_total_mb = kb(&mut it),
            Some("SwapFree:") => swap_free = kb(&mut it),
            _ => {}
        }
    }
    if m.total_mb > 0.0 {
        m.used_mb = (m.total_mb - m.available_mb).max(0.0);
        m.pct = 100.0 * m.used_mb / m.total_mb;
    }
    m.swap_used_mb = (m.swap_total_mb - swap_free).max(0.0);
    m
}

/// Loopback-excluded (received bytes, sent bytes) totals (original).
pub fn parse_net_dev(text: &str) -> (u64, u64) {
    let (mut rx, mut tx) = (0u64, 0u64);
    for line in text.lines().skip(2) {
        let Some((iface, rest)) = line.split_once(':') else { continue };
        if iface.trim() == "lo" {
            continue;
        }
        let v: Vec<u64> = rest.split_whitespace().filter_map(|s| s.parse().ok()).collect();
        if v.len() >= 9 {
            rx += v[0];
            tx += v[8];
        }
    }
    (rx, tx)
}

/// Whole-disk (sectors read, sectors written); partitions excluded
/// so nothing is counted twice (original rule).
pub fn parse_diskstats(text: &str) -> (u64, u64) {
    let (mut rd, mut wr) = (0u64, 0u64);
    for line in text.lines() {
        let f: Vec<&str> = line.split_whitespace().collect();
        if f.len() < 10 {
            continue;
        }
        let name = f[2];
        let is_disk = (name.starts_with("sd") || name.starts_with("vd") || name.starts_with("xvd"))
            && name.chars().last().map(|c| c.is_ascii_alphabetic()).unwrap_or(false)
            || (name.starts_with("nvme") && name.contains('n') && !name.contains('p'))
            || (name.starts_with("mmcblk") && !name.contains('p'));
        if !is_disk {
            continue;
        }
        rd += f[5].parse::<u64>().unwrap_or(0);
        wr += f[9].parse::<u64>().unwrap_or(0);
    }
    (rd, wr)
}

pub fn parse_hwmon_temp(milli: &str) -> Option<f64> {
    milli.trim().parse::<f64>().ok().map(|v| v / 1000.0).filter(|v| *v > 0.0 && *v < 150.0)
}

pub fn parse_loadavg(text: &str) -> [f64; 3] {
    let v: Vec<f64> = text.split_whitespace().take(3).filter_map(|s| s.parse().ok()).collect();
    [
        v.first().copied().unwrap_or(0.0),
        v.get(1).copied().unwrap_or(0.0),
        v.get(2).copied().unwrap_or(0.0),
    ]
}

pub fn parse_uptime(text: &str) -> u64 {
    text.split_whitespace()
        .next()
        .and_then(|s| s.parse::<f64>().ok())
        .unwrap_or(0.0) as u64
}

/// First `model name` from /proc/cpuinfo ("" when absent, e.g. ARM
/// boards that only list `Model` / hardware lines — those are tried
/// next, still without inventing anything).
pub fn parse_cpu_model(text: &str) -> String {
    for key in ["model name", "Model", "Hardware"] {
        for line in text.lines() {
            if let Some((k, v)) = line.split_once(':') {
                if k.trim() == key && !v.trim().is_empty() {
                    return v.trim().to_string();
                }
            }
        }
    }
    String::new()
}

/// PRETTY_NAME from /etc/os-release ("" when absent).
pub fn parse_os_release(text: &str) -> String {
    for line in text.lines() {
        if let Some(rest) = line.strip_prefix("PRETTY_NAME=") {
            return rest.trim().trim_matches('"').to_string();
        }
    }
    String::new()
}

/// `df -P -k /` output -> (used %, total GB, used GB) (original).
pub fn parse_df_root(text: &str) -> (f64, f64, f64) {
    if let Some(line) = text.lines().nth(1) {
        let f: Vec<&str> = line.split_whitespace().collect();
        if f.len() >= 5 {
            let total_kb: f64 = f[1].parse().unwrap_or(0.0);
            let used_kb: f64 = f[2].parse().unwrap_or(0.0);
            let pct: f64 = f[4].trim_end_matches('%').parse().unwrap_or(0.0);
            return (pct, total_kb / 1_048_576.0, used_kb / 1_048_576.0);
        }
    }
    (0.0, 0.0, 0.0)
}

/// nvidia-smi csv line -> (util %, name, temp °C) (original order).
pub fn parse_nvidia_smi(text: &str) -> (Option<f64>, Option<String>, Option<f64>) {
    if let Some(line) = text.lines().next() {
        let f: Vec<&str> = line.split(',').map(|s| s.trim()).collect();
        if f.len() >= 3 {
            return (f[0].parse().ok(), Some(f[2].to_string()), f[1].parse().ok());
        }
    }
    (None, None, None)
}

// ---------- formatting / copyable summary ----------
pub fn fmt_uptime(sec: u64) -> String {
    let d = sec / 86_400;
    let h = (sec % 86_400) / 3_600;
    let m = (sec % 3_600) / 60;
    if d > 0 {
        format!("{d}d {h}h {m}m")
    } else if h > 0 {
        format!("{h}h {m}m")
    } else {
        format!("{m}m")
    }
}

fn opt_pct(v: Option<f64>) -> String {
    v.map(|x| format!("{x:.0}%")).unwrap_or_else(|| "n/a".into())
}
fn opt_temp(v: Option<f64>) -> String {
    v.map(|x| format!("{x:.0}°C")).unwrap_or_else(|| "n/a".into())
}

/// Plain-text summary for the clipboard. English labels in both UI
/// languages so a pasted summary reads the same everywhere; missing
/// sensors are "n/a", never a made-up number.
pub fn summary_text(s: &Snapshot) -> String {
    let mut lines = vec![
        format!("OMA-SystemInfo — {}", if s.hostname.is_empty() { "this computer" } else { &s.hostname }),
    ];
    if !s.os_name.is_empty() || !s.kernel.is_empty() {
        lines.push(format!("OS: {} (kernel {})", s.os_name, s.kernel));
    }
    lines.push(format!(
        "CPU: {:.0}%  {} ({} cores)  load {:.2} {:.2} {:.2}",
        s.cpu_pct, s.cpu_model, s.cpu_cores, s.load[0], s.load[1], s.load[2]
    ));
    lines.push(format!(
        "Memory: {:.0}%  {:.1} / {:.1} GB used, {:.1} GB available, swap {:.1} / {:.1} GB",
        s.mem.pct,
        s.mem.used_mb / 1024.0,
        s.mem.total_mb / 1024.0,
        s.mem.available_mb / 1024.0,
        s.mem.swap_used_mb / 1024.0,
        s.mem.swap_total_mb / 1024.0
    ));
    lines.push(format!(
        "Disk (/): {:.0}%  {:.1} / {:.1} GB used  read {:.1} MB/s, write {:.1} MB/s",
        s.disk_pct, s.disk_used_gb, s.disk_total_gb, s.disk_read_mbps, s.disk_write_mbps
    ));
    lines.push(format!(
        "Network: down {:.1} Mbps, up {:.1} Mbps  (since boot: {:.1} GB down, {:.1} GB up)",
        s.net_down_mbps,
        s.net_up_mbps,
        s.net_rx_bytes as f64 / 1e9,
        s.net_tx_bytes as f64 / 1e9
    ));
    lines.push(format!(
        "Temperature: {} ({})",
        opt_temp(s.temp_c),
        s.temp_source.as_deref().unwrap_or("no sensor")
    ));
    lines.push(format!(
        "GPU: {}  {}  {}",
        s.gpu_name.as_deref().unwrap_or("n/a"),
        opt_pct(s.gpu_pct),
        opt_temp(s.gpu_temp_c)
    ));
    if s.batteries.is_empty() {
        lines.push("Battery: n/a (no battery)".into());
    } else {
        for b in &s.batteries {
            lines.push(format!(
                "Battery {}: {} {} {}",
                b.name,
                b.capacity_pct.map(|v| format!("{v:.0}%")).unwrap_or_else(|| "n/a".into()),
                b.status, b.health
            ));
        }
    }
    for m in &s.mounts {
        lines.push(format!(
            "Mount {} ({} {}): {:.0}%  {:.1} / {:.1} GB used, {:.1} GB available{}",
            m.mountpoint, m.device, m.fstype, m.pct, m.used_gb, m.total_gb, m.avail_gb,
            if m.readonly { " (read-only)" } else { "" }
        ));
    }
    if !s.sensors.is_empty() {
        let parts: Vec<String> = s.sensors.iter().take(12)
            .map(|r| format!("{}/{} {:.0}{}", r.chip, r.label, r.value, r.unit))
            .collect();
        lines.push(format!("Sensors: {}", parts.join(", ")));
    }
    lines.push(format!("Uptime: {}", fmt_uptime(s.uptime_sec)));
    lines.join("\n")
}

// ---------- live reading ----------
fn read(p: &str) -> String {
    std::fs::read_to_string(p).unwrap_or_default()
}

/// Highest-priority hwmon temperature (original priority rules).
pub fn read_temp() -> (Option<f64>, Option<String>) {
    let base = Path::new("/sys/class/hwmon");
    let Ok(entries) = std::fs::read_dir(base) else { return (None, None) };
    let mut best: Option<(i32, f64, String)> = None;
    for e in entries.flatten() {
        let dir = e.path();
        let name = read(&dir.join("name").to_string_lossy()).trim().to_string();
        let prio = match name.as_str() {
            "coretemp" | "k10temp" | "zenpower" | "cpu_thermal" => 3,
            "acpitz" => 2,
            _ => 1,
        };
        if let Ok(files) = std::fs::read_dir(&dir) {
            for f in files.flatten() {
                let fname = f.file_name().to_string_lossy().to_string();
                if fname.starts_with("temp") && fname.ends_with("_input") {
                    if let Some(t) = parse_hwmon_temp(&read(&f.path().to_string_lossy())) {
                        let better = match &best {
                            None => true,
                            Some((p, bt, _)) => prio > *p || (prio == *p && t > *bt),
                        };
                        if better {
                            best = Some((prio, t, name.clone()));
                        }
                    }
                }
            }
        }
    }
    match best {
        Some((_, t, n)) => (Some(t), Some(n)),
        None => (None, None),
    }
}

/// NVIDIA via nvidia-smi, AMD via sysfs gpu_busy_percent; anything
/// else stays None (original honest limit, e.g. Intel iGPU).
pub fn read_gpu() -> (Option<f64>, Option<String>, Option<f64>) {
    let mut gpu_cmd = std::process::Command::new("nvidia-smi");
    apply_child_env(&mut gpu_cmd);
    if let Ok(out) = gpu_cmd
        .args(["--query-gpu=utilization.gpu,temperature.gpu,name", "--format=csv,noheader,nounits"])
        .output()
    {
        if out.status.success() {
            let parsed = parse_nvidia_smi(&String::from_utf8_lossy(&out.stdout));
            if parsed.1.is_some() {
                return parsed;
            }
        }
    }
    if let Ok(entries) = std::fs::read_dir("/sys/class/drm") {
        for e in entries.flatten() {
            let busy = e.path().join("device/gpu_busy_percent");
            if let Ok(v) = std::fs::read_to_string(&busy) {
                if let Ok(pct) = v.trim().parse::<f64>() {
                    return (Some(pct), Some("AMD GPU".into()), None);
                }
            }
        }
    }
    (None, None, None)
}

pub fn read_disk_root() -> (f64, f64, f64) {
    // statvfs("/") directly — no df child process (v3).
    match statvfs_usage("/") {
        Some((pct, total, used, _avail)) => (pct, total, used),
        None => (0.0, 0.0, 0.0),
    }
}

/// Stateful reader: CPU %, network and disk rates need the previous
/// counters, measured over real elapsed time (original rule).
pub struct Sampler {
    prev_cpu: Option<CpuTimes>,
    prev_cores: Vec<CpuTimes>,
    prev_net: Option<(u64, u64)>,
    prev_disk: Option<(u64, u64)>,
    prev_instant: Option<Instant>,
    gpu_cache: (i64, Option<f64>, Option<String>, Option<f64>),
    hostname: String,
    os_name: String,
    kernel: String,
    cpu_model: String,
}

impl Default for Sampler {
    fn default() -> Self {
        Self::new()
    }
}

impl Sampler {
    pub fn new() -> Self {
        Self {
            prev_cpu: None,
            prev_cores: Vec::new(),
            prev_net: None,
            prev_disk: None,
            prev_instant: None,
            gpu_cache: (0, None, None, None),
            hostname: read("/proc/sys/kernel/hostname").trim().to_string(),
            os_name: parse_os_release(&read("/etc/os-release")),
            kernel: read("/proc/sys/kernel/osrelease").trim().to_string(),
            cpu_model: parse_cpu_model(&read("/proc/cpuinfo")),
        }
    }

    pub fn snapshot(&mut self) -> Snapshot {
        let ts = now_ts();
        let now_instant = Instant::now();
        let elapsed = self
            .prev_instant
            .map(|p| now_instant.duration_since(p).as_secs_f64())
            .filter(|e| *e >= 0.05)
            .unwrap_or(1.0);

        let cpu_lines = parse_cpu_lines(&read("/proc/stat"));
        let cur_cpu = cpu_lines.first().map(|(_, t)| *t).unwrap_or_default();
        let cpu_pct = self.prev_cpu.map(|p| cpu_percent(p, cur_cpu)).unwrap_or(0.0);
        self.prev_cpu = Some(cur_cpu);
        let cores_now: Vec<CpuTimes> = cpu_lines.iter().skip(1).map(|(_, t)| *t).collect();
        let cpu_per_core: Vec<f64> = if self.prev_cores.len() == cores_now.len() {
            self.prev_cores
                .iter()
                .zip(cores_now.iter())
                .map(|(p, c)| cpu_percent(*p, *c))
                .collect()
        } else {
            vec![0.0; cores_now.len()]
        };
        let cpu_cores = cores_now.len();
        self.prev_cores = cores_now;

        let mem = parse_meminfo_full(&read("/proc/meminfo"));
        let (disk_pct, disk_total_gb, disk_used_gb) = read_disk_root();

        let disk = parse_diskstats(&read("/proc/diskstats"));
        let (disk_read_mbps, disk_write_mbps) = match self.prev_disk {
            // sectors are 512 bytes
            Some((prd, pwr)) => (
                disk.0.saturating_sub(prd) as f64 * 512.0 / elapsed / 1_000_000.0,
                disk.1.saturating_sub(pwr) as f64 * 512.0 / elapsed / 1_000_000.0,
            ),
            None => (0.0, 0.0),
        };
        self.prev_disk = Some(disk);

        let net = parse_net_dev(&read("/proc/net/dev"));
        let (net_down_mbps, net_up_mbps) = match self.prev_net {
            Some((prx, ptx)) => (
                net.0.saturating_sub(prx) as f64 * 8.0 / elapsed / 1_000_000.0,
                net.1.saturating_sub(ptx) as f64 * 8.0 / elapsed / 1_000_000.0,
            ),
            None => (0.0, 0.0),
        };
        self.prev_net = Some(net);
        self.prev_instant = Some(now_instant);

        // nvidia-smi costs a process spawn; cache for 2 s (original).
        if ts - self.gpu_cache.0 >= 2 {
            let (g, n, gt) = read_gpu();
            self.gpu_cache = (ts, g, n, gt);
        }
        let (gpu_pct, gpu_name, gpu_temp_c) =
            (self.gpu_cache.1, self.gpu_cache.2.clone(), self.gpu_cache.3);
        let (mut temp_c, mut temp_source) = read_temp();
        if temp_c.is_none() {
            // Original fallback: GPU temperature when no CPU sensor.
            temp_c = gpu_temp_c;
            if temp_c.is_some() {
                temp_source = Some("GPU".into());
            }
        }

        Snapshot {
            ts,
            hostname: self.hostname.clone(),
            os_name: self.os_name.clone(),
            kernel: self.kernel.clone(),
            cpu_model: self.cpu_model.clone(),
            cpu_cores,
            cpu_pct,
            cpu_per_core,
            load: parse_loadavg(&read("/proc/loadavg")),
            mem,
            disk_pct,
            disk_total_gb,
            disk_used_gb,
            disk_read_mbps,
            disk_write_mbps,
            net_down_mbps,
            net_up_mbps,
            net_rx_bytes: net.0,
            net_tx_bytes: net.1,
            temp_c,
            temp_source,
            gpu_pct,
            gpu_name,
            gpu_temp_c,
            uptime_sec: parse_uptime(&read("/proc/uptime")),
            mounts: read_mounts(),
            batteries: read_batteries(),
            sensors: read_sensors(),
        }
    }
}

// ---------- v3: statvfs mounts, battery, sensors, SMART ----------

/// Filesystem usage straight from the statvfs(2) syscall — no `df`
/// child process. Returns (used %, total GB, used GB, avail GB).
/// Used = total - free (df's rule); avail is what an unprivileged
/// user can still write (f_bavail).
pub fn statvfs_usage(path: &str) -> Option<(f64, f64, f64, f64)> {
    use std::ffi::CString;
    let cpath = CString::new(path).ok()?;
    // SAFETY: cpath is a valid NUL-terminated string for the call;
    // buf is zeroed and only read when statvfs returns 0.
    unsafe {
        let mut buf: libc::statvfs = std::mem::zeroed();
        if libc::statvfs(cpath.as_ptr(), &mut buf) != 0 {
            return None;
        }
        let frsize = if buf.f_frsize > 0 { buf.f_frsize } else { buf.f_bsize } as f64;
        if frsize <= 0.0 || buf.f_blocks == 0 {
            return None;
        }
        let total = buf.f_blocks as f64 * frsize;
        let free = buf.f_bfree as f64 * frsize;
        let avail = buf.f_bavail as f64 * frsize;
        let used = (total - free).max(0.0);
        // df percent: used / (used + avail), so reserved blocks count.
        let denom = used + avail;
        let pct = if denom > 0.0 { 100.0 * used / denom } else { 0.0 };
        Some((pct, total / 1e9, used / 1e9, avail / 1e9))
    }
}

const PSEUDO_FS: &[&str] = &[
    "proc", "sysfs", "devtmpfs", "devpts", "cgroup", "cgroup2", "mqueue",
    "debugfs", "tracefs", "securityfs", "pstore", "bpf", "configfs",
    "fusectl", "ramfs", "autofs", "binfmt_misc", "hugetlbfs", "nsfs",
    "squashfs", "overlay", "efivarfs", "rpc_pipefs", "selinuxfs",
];

fn unescape_mount(s: &str) -> String {
    s.replace("\\040", " ").replace("\\011", "\t")
        .replace("\\012", "\n").replace("\\134", "\\")
}

/// Parse /proc/self/mounts into (device, mountpoint, fstype, readonly),
/// pseudo filesystems and duplicate mountpoints removed (pure).
pub fn parse_mounts(text: &str) -> Vec<(String, String, String, bool)> {
    let mut out: Vec<(String, String, String, bool)> = Vec::new();
    for line in text.lines() {
        let f: Vec<&str> = line.split_whitespace().collect();
        if f.len() < 4 {
            continue;
        }
        let (device, mountpoint, fstype) =
            (unescape_mount(f[0]), unescape_mount(f[1]), f[2].to_string());
        if PSEUDO_FS.contains(&fstype.as_str()) {
            continue;
        }
        if out.iter().any(|m| m.1 == mountpoint) {
            continue;
        }
        let readonly = f[3].split(',').any(|o| o == "ro");
        out.push((device, mountpoint, fstype, readonly));
    }
    out
}

/// Every real mount with statvfs usage, root first then by path.
pub fn read_mounts() -> Vec<MountInfo> {
    let mut mounts: Vec<MountInfo> = parse_mounts(&read("/proc/self/mounts"))
        .into_iter()
        .filter_map(|(device, mountpoint, fstype, readonly)| {
            let (pct, total_gb, used_gb, avail_gb) = statvfs_usage(&mountpoint)?;
            Some(MountInfo { device, mountpoint, fstype, total_gb, used_gb, avail_gb, pct, readonly })
        })
        .collect();
    mounts.sort_by(|a, b| {
        (a.mountpoint != "/").cmp(&(b.mountpoint != "/"))
            .then_with(|| a.mountpoint.cmp(&b.mountpoint))
    });
    mounts.truncate(64);
    mounts
}

/// Battery fields from one /sys/class/power_supply/BAT* directory's
/// file contents (pure; missing files stay None/empty, never made up).
pub fn battery_from_files(name: &str, get: impl Fn(&str) -> String) -> BatteryInfo {
    BatteryInfo {
        name: name.to_string(),
        capacity_pct: get("capacity").trim().parse::<f64>().ok()
            .filter(|v| (0.0..=100.0).contains(v)),
        status: get("status").trim().to_string(),
        health: get("health").trim().to_string(),
        cycle_count: get("cycle_count").trim().parse::<u64>().ok(),
        voltage_v: get("voltage_now").trim().parse::<f64>().ok()
            .filter(|v| *v > 0.0).map(|uv| uv / 1_000_000.0),
        model: get("model_name").trim().to_string(),
    }
}

pub fn read_batteries() -> Vec<BatteryInfo> {
    let mut out = Vec::new();
    if let Ok(entries) = std::fs::read_dir("/sys/class/power_supply") {
        let mut dirs: Vec<PathBuf> = entries.flatten().map(|e| e.path()).collect();
        dirs.sort();
        for dir in dirs {
            if read(&dir.join("type").to_string_lossy()).trim() != "Battery" {
                continue;
            }
            let name = dir.file_name().map(|n| n.to_string_lossy().to_string())
                .unwrap_or_default();
            out.push(battery_from_files(&name, |f| {
                read(&dir.join(f).to_string_lossy())
            }));
        }
    }
    out
}

/// All hwmon temperature / fan / voltage readings plus thermal
/// zones. Labels come from *_label files when present.
pub fn read_sensors() -> Vec<SensorReading> {
    let mut out: Vec<SensorReading> = Vec::new();
    if let Ok(entries) = std::fs::read_dir("/sys/class/hwmon") {
        let mut dirs: Vec<PathBuf> = entries.flatten().map(|e| e.path()).collect();
        dirs.sort();
        for dir in dirs {
            let chip = read(&dir.join("name").to_string_lossy()).trim().to_string();
            if chip.is_empty() {
                continue;
            }
            let mut files: Vec<PathBuf> = std::fs::read_dir(&dir)
                .map(|rd| rd.flatten().map(|e| e.path()).collect())
                .unwrap_or_default();
            files.sort();
            for f in files {
                let fname = f.file_name().map(|n| n.to_string_lossy().to_string())
                    .unwrap_or_default();
                let Some(stem) = fname.strip_suffix("_input") else { continue };
                let raw = read(&f.to_string_lossy());
                let label_file = read(&dir.join(format!("{stem}_label")).to_string_lossy());
                let label = if label_file.trim().is_empty() {
                    stem.to_string()
                } else {
                    label_file.trim().to_string()
                };
                if stem.starts_with("temp") {
                    if let Some(t) = parse_hwmon_temp(&raw) {
                        out.push(SensorReading { chip: chip.clone(), kind: "temperature".into(),
                            label, value: t, unit: "°C".into() });
                    }
                } else if stem.starts_with("fan") {
                    if let Ok(rpm) = raw.trim().parse::<f64>() {
                        if rpm >= 0.0 {
                            out.push(SensorReading { chip: chip.clone(), kind: "fan".into(),
                                label, value: rpm, unit: "RPM".into() });
                        }
                    }
                } else if stem.starts_with("in") {
                    if let Ok(mv) = raw.trim().parse::<f64>() {
                        if mv > 0.0 {
                            out.push(SensorReading { chip: chip.clone(), kind: "voltage".into(),
                                label, value: mv / 1000.0, unit: "V".into() });
                        }
                    }
                }
            }
        }
    }
    if let Ok(entries) = std::fs::read_dir("/sys/class/thermal") {
        let mut dirs: Vec<PathBuf> = entries.flatten().map(|e| e.path())
            .filter(|p| p.file_name().map(|n| n.to_string_lossy().starts_with("thermal_zone"))
                .unwrap_or(false))
            .collect();
        dirs.sort();
        for dir in dirs {
            if let Some(t) = parse_hwmon_temp(&read(&dir.join("temp").to_string_lossy())) {
                let zone = read(&dir.join("type").to_string_lossy()).trim().to_string();
                out.push(SensorReading {
                    chip: "thermal".into(), kind: "temperature".into(),
                    label: if zone.is_empty() { "zone".into() } else { zone },
                    value: t, unit: "°C".into(),
                });
            }
        }
    }
    out.truncate(128);
    out
}

/// Parse `smartctl -H -A -i` text (pure): overall health, model,
/// temperature, power-on hours. Anything absent stays None/"n/a".
pub fn parse_smartctl(device: &str, text: &str) -> SmartInfo {
    let mut info = SmartInfo {
        device: device.to_string(), model: String::new(),
        health: "n/a".into(), temp_c: None, power_on_hours: None, note: String::new(),
    };
    for line in text.lines() {
        let l = line.trim();
        if let Some(rest) = l.strip_prefix("SMART overall-health self-assessment test result:") {
            info.health = rest.trim().to_string();
        } else if let Some(rest) = l.strip_prefix("SMART Health Status:") {
            info.health = rest.trim().to_string();
        } else if let Some(rest) = l.strip_prefix("Device Model:")
            .or_else(|| l.strip_prefix("Model Number:"))
            .or_else(|| l.strip_prefix("Model Family:"))
        {
            if info.model.is_empty() {
                info.model = rest.trim().to_string();
            }
        } else if let Some(rest) = l.strip_prefix("Temperature:") {
            // NVMe: "Temperature:                        41 Celsius"
            if info.temp_c.is_none() {
                info.temp_c = rest.split_whitespace().next()
                    .and_then(|v| v.parse::<f64>().ok());
            }
        } else if let Some(rest) = l.strip_prefix("Power On Hours:") {
            info.power_on_hours = rest.trim().replace(',', "").split_whitespace()
                .next().and_then(|v| v.parse::<u64>().ok());
        } else {
            // ATA attribute rows: id name flag value worst thresh type updated when_failed raw
            let f: Vec<&str> = l.split_whitespace().collect();
            if f.len() >= 10 {
                if f[0] == "194" && info.temp_c.is_none() {
                    info.temp_c = f[9].parse::<f64>().ok().filter(|v| *v > 0.0 && *v < 150.0);
                } else if f[0] == "9" && info.power_on_hours.is_none() {
                    info.power_on_hours = f[9].parse::<u64>().ok();
                }
            }
        }
    }
    if info.health == "n/a" && info.note.is_empty() {
        info.note = "smartctl gave no health result (permission or unsupported device)".into();
    }
    info
}

/// Whole disks worth a SMART query (sd/vd/xvd/nvme/mmcblk, no
/// partitions, no loop/ram). Model from sysfs as a fallback.
pub fn smart_devices() -> Vec<(String, String)> {
    let mut out = Vec::new();
    if let Ok(entries) = std::fs::read_dir("/sys/block") {
        let mut names: Vec<String> = entries.flatten()
            .map(|e| e.file_name().to_string_lossy().to_string()).collect();
        names.sort();
        for name in names {
            let is_disk = ((name.starts_with("sd") || name.starts_with("vd")
                    || name.starts_with("xvd"))
                && name.chars().last().map(|c| c.is_ascii_alphabetic()).unwrap_or(false))
                || (name.starts_with("nvme") && !name.contains('p'))
                || (name.starts_with("mmcblk") && !name.contains('p'));
            if !is_disk {
                continue;
            }
            let model = read(&format!("/sys/block/{name}/device/model"))
                .trim().to_string();
            out.push((format!("/dev/{name}"), model));
        }
    }
    out.truncate(8);
    out
}

/// SMART health per disk via smartctl when installed. Read-only,
/// argument array, no sudo/password: when the tool or permission
/// is missing the row honestly says n/a with the reason.
pub fn read_smart() -> Vec<SmartInfo> {
    smart_devices().into_iter().map(|(device, sysfs_model)| {
        let mut cmd = std::process::Command::new("smartctl");
        apply_child_env(&mut cmd);
        match cmd.args(["-H", "-A", "-i", &device]).output() {
            Ok(out) => {
                let text = format!("{}\n{}",
                    String::from_utf8_lossy(&out.stdout),
                    String::from_utf8_lossy(&out.stderr));
                let mut info = parse_smartctl(&device, &text);
                if info.model.is_empty() {
                    info.model = sysfs_model;
                }
                info
            }
            Err(e) => SmartInfo {
                device, model: sysfs_model, health: "n/a".into(),
                temp_c: None, power_on_hours: None,
                note: format!("smartctl not available: {e}"),
            },
        }
    }).collect()
}
