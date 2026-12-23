//! OMA-SystemInfo shell: read-only live system readings, split
//! from the BuffloALL v11 system module. Nothing here changes the
//! system — no kill, no cache drop, no settings of other programs.
//! The only external tools are read-only queries (`df`,
//! `nvidia-smi`) run as argument arrays, never a shell, with the
//! AppImage environment cleaned by the core crate.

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
            quit
        ])
        .run(tauri::generate_context!())
        .expect("error while running OMA-SystemInfo");
}
