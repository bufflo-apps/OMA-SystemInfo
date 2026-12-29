# OMA-SystemInfo changelog

## v5 (0.5.0) — 2026-12-29
- Real RAM usage Top 10 by PSS (`/proc/<pid>/smaps_rollup`, shared
  pages split between processes), grouped by executable with process
  count, PSS, % of total RAM, used/available/cache summary.
  Unreadable smaps fall back to RSS and the count is shown.
- Unused-cache reclaim (`sync` + `drop_caches=3`) every 10 minutes:
  one pkexec approval installs systemd timer
  `oma-memory-reclaim.timer` (OnUnitActiveSec=10min), reclaims once
  immediately, then every 10 minutes even with the app closed.
  Status (on/off, last, next), remove completely, reclaim now.
  Off until turned on; no password stored. This is the one
  exception to the otherwise read-only design.

## v4 — 2026-12-28
- Changelog/version-display rebuild of v3. No functional change.

## v3 (0.3.0) — 2026-12-28
- statvfs mounts (df removed), battery, full sensors, SMART check
  button, export txt/json/csv, opt-in threshold alerts, polling
  stops when hidden, strict CSP, search filter.

## v2 — 2026-12-24
- Display name unified to OMA-SystemInfo. No functional change.

## v1 — 2026-12-23
- CPU/memory/disk/network/temperature/GPU/uptime live cards +
  per-core bars + graph, refresh interval, copyable summary.
