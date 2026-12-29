//! OMA-SystemInfo shell: live system readings, split from the
//! BuffloALL v11 system module. Read-only except one explicit v5
//! exception: unused-cache reclaim every 10 minutes via a systemd
//! timer the user installs/removes by button (one pkexec approval,
//! no stored password), plus the real RAM top 10 by PSS.
//! Disk usage comes from statvfs(2) in the core crate. The only
//! external tools are read-only queries (`nvidia-smi`, `smartctl`)
//! and, only when the user turned alerts on, `notify-send` — all
//! argument arrays, never a shell, AppImage environment cleaned.

use omasysteminfo_core as core;
use serde::Serialize;
use std::path::PathBuf;
use std::sync::Mutex;

struct AppState {
    sampler: Mutex<core::Sampler>,
}

#[derive(Serialize)]
struct StateView {
    settings: core::Settings,
    data_path: String,
}

#[derive(Serialize)]
struct SnapshotView {
    snapshot: core::Snapshot,
    /// Copyable plain-text summary of the same reading.
    summary: String,
}

fn data_dir() -> PathBuf {
    if let Ok(x) = std::env::var("XDG_DATA_HOME") {
        if !x.is_empty() {
            return PathBuf::from(x).join("omasysteminfo");
        }
    }
    let home = std::env::var("HOME").unwrap_or_else(|_| ".".into());
    PathBuf::from(home).join(".local/share/omasysteminfo")
}

fn settings_path() -> PathBuf {
    data_dir().join("settings.json")
}

fn load_settings() -> core::Settings {
    std::fs::read_to_string(settings_path())
        .ok()
        .and_then(|s| serde_json::from_str::<core::Settings>(&s).ok())
        .unwrap_or_default()
        .normalized()
}

#[tauri::command]
fn get_state() -> StateView {
    StateView {
        settings: load_settings(),
        data_path: settings_path().to_string_lossy().to_string(),
    }
}

#[tauri::command]
async fn get_snapshot(state: tauri::State<'_, AppState>) -> Result<SnapshotView, String> {
    // Sampler is behind a Mutex (rates need previous counters);
    // a poisoned lock still holds usable counters, so recover it
    // instead of failing every later reading.
    let snapshot = {
        let mut sampler = state
            .sampler
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        sampler.snapshot()
    };
    let summary = core::summary_text(&snapshot);
    Ok(SnapshotView { snapshot, summary })
}

#[tauri::command]
fn save_settings(settings: core::Settings) -> Result<core::Settings, String> {
    let settings = settings.normalized();
    let dir = data_dir();
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let text = serde_json::to_string_pretty(&settings).map_err(|e| e.to_string())?;
    std::fs::write(settings_path(), text).map_err(|e| e.to_string())?;
    Ok(settings)
}

/// SMART is slow and can stall on odd USB bridges, so it is NOT
/// part of the polling snapshot: only this explicit button runs it.
#[tauri::command]
async fn get_smart() -> Vec<core::SmartInfo> {
    tauri::async_runtime::spawn_blocking(core::read_smart)
        .await
        .unwrap_or_default()
}

fn download_dir() -> PathBuf {
    // Respect XDG user dirs when present, else ~/Downloads.
    let home = std::env::var("HOME").unwrap_or_else(|_| ".".into());
    let dirs_file = PathBuf::from(&home).join(".config/user-dirs.dirs");
    if let Ok(text) = std::fs::read_to_string(&dirs_file) {
        for line in text.lines() {
            if let Some(rest) = line.strip_prefix("XDG_DOWNLOAD_DIR=") {
                let v = rest.trim().trim_matches('"')
                    .replace("$HOME", &home);
                if !v.is_empty() {
                    return PathBuf::from(v);
                }
            }
        }
    }
    PathBuf::from(home).join("Downloads")
}

/// Export summary/snapshot/history to a new file in Downloads.
/// The name is built here from a sanitized stem + fixed extension;
/// an existing file is never overwritten (-1, -2, ... added).
#[tauri::command]
fn export_file(stem: String, ext: String, content: String) -> Result<String, String> {
    if !["txt", "json", "csv"].contains(&ext.as_str()) {
        return Err("unsupported export type".into());
    }
    if content.len() > 5_000_000 {
        return Err("export too large".into());
    }
    let stem: String = stem.chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .take(80).collect();
    let stem = if stem.is_empty() { "omasysteminfo".to_string() } else { stem };
    let dir = download_dir();
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let mut path = dir.join(format!("{stem}.{ext}"));
    let mut n = 1;
    while path.exists() {
        path = dir.join(format!("{stem}-{n}.{ext}"));
        n += 1;
        if n > 999 { return Err("too many exports with this name".into()); }
    }
    std::fs::write(&path, content).map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().to_string())
}

/// Desktop notification for a threshold alert. Only ever called
/// when the user enabled alerts in Settings (default off).
/// Returns false when notify-send is not installed; the in-app
/// alert bar still shows either way.
#[tauri::command]
fn notify(title: String, body: String) -> bool {
    let mut cmd = std::process::Command::new("notify-send");
    core::apply_child_env(&mut cmd);
    cmd.args(["-a", "OMA-SystemInfo", "--", &title, &body])
        .spawn()
        .is_ok()
}


// ---------- v5 실제 RAM Top 10 + 안 쓰는 캐시 회수 (10분마다) ----------
#[tauri::command]
async fn get_ram_top10() -> core::RamTop {
    tauri::async_runtime::spawn_blocking(core::read_ram_top10).await.unwrap_or_default()
}

#[tauri::command]
async fn get_reclaim_status() -> core::ReclaimStatus {
    tauri::async_runtime::spawn_blocking(core::reclaim_status).await.unwrap_or_default()
}

#[tauri::command]
async fn reclaim_install_cmd() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(core::reclaim_install).await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn reclaim_remove_cmd() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(core::reclaim_remove).await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn reclaim_now_cmd() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(core::reclaim_now).await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
fn quit(app: tauri::AppHandle) {
    app.exit(0);
}

pub fn run() {
    tauri::Builder::default()
        .manage(AppState { sampler: Mutex::new(core::Sampler::new()) })
        .invoke_handler(tauri::generate_handler![
            get_state,
            get_snapshot,
            save_settings,
            get_smart,
            export_file,
            notify,
            get_ram_top10,
            get_reclaim_status,
            reclaim_install_cmd,
            reclaim_remove_cmd,
            reclaim_now_cmd,
            quit
        ])
        .run(tauri::generate_context!())
        .expect("error while running OMA-SystemInfo");
}
