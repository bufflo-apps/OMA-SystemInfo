# OMA-SystemInfo

## v5 (0.5.0) — real RAM Top 10 (PSS) + unused-cache reclaim every 10 minutes

(v4 was a changelog/version-display rebuild of v3 with no functional
change, so this functional release is v5.)

- **Real RAM usage Top 10 (PSS)** under the cards. PSS from
  `/proc/<pid>/smaps_rollup` splits shared pages between processes,
  so it is the RAM each app actually holds — RSS sums double-count
  shared libraries. Grouped by executable, with process count, PSS,
  % of total RAM, and used/available/cache summary. Processes whose
  smaps cannot be read (owned by another user) fall back to RSS and
  the screen says how many. Refreshes every 5 seconds.
- **Unused-cache reclaim every 10 minutes** — the one exception to
  read-only, added on request. `sync` +
  `echo 3 > /proc/sys/vm/drop_caches`. That file is root-only, so
  instead of asking for a password every 10 minutes, the
  "Reclaim every 10 min: turn on" button asks for one admin approval
  (pkexec system window, nothing stored) and installs a systemd
  timer (`oma-memory-reclaim.timer`, OnUnitActiveSec=10min). It
  reclaims once immediately, then every 10 minutes even when this
  app is closed. Status line shows on/off, last and next run.
  "Turn off (remove)" deletes timer/service/script completely.
  "Reclaim now" runs it once. Note: cache is not wasted RAM —
  dropping it can make the next reads slower; it is off until you
  turn it on.
- Check: bottom version `omasysteminfo-v5 · v0.5.0`; Top 10 shows
  real numbers; turn auto reclaim on, approve once, status shows ON
  with last/next times.


## v3 (0.3.0) — mounts, battery, sensors, SMART, export, alerts

Live system info for Linux, split from the BuffloALL system module.
**Read-only** — it never kills programs, drops caches, blocks
anything or changes a setting, and needs no root or password.
Anything this computer does not expose shows `n/a`, never a
made-up number.

- CPU total % + per-core bars, model, cores, load 1/5/15;
  memory %/GB, available, cache, swap (used = total − MemAvailable);
  network down/up Mbps + since-boot totals (loopback excluded);
  temperature (hwmon, GPU fallback), GPU (nvidia-smi / AMD sysfs);
  uptime, hostname, OS, kernel; CPU/memory recent graph.
- **Disk via statvfs(2)** — no `df` child process. Root usage plus
  a **mounts table**: every real mount (device, type, used,
  available, %, read-only tag; pseudo filesystems filtered),
  root first.
- **Battery** card: capacity %, status, health, cycle count,
  voltage from `/sys/class/power_supply`. Desktop with no battery
  → `n/a`.
- **Sensors**: every hwmon temperature / fan RPM / voltage reading
  with its label, plus thermal zones — not just the one CPU temp.
- **SMART**: the “Check SMART” button runs `smartctl -H -A -i`
  once per whole disk (read-only, argument array, **no sudo**).
  It is never part of polling. No smartctl / no permission /
  unsupported disk → `n/a` with the reason shown.
- **Export** (File menu or summary buttons): summary `.txt`,
  snapshot `.json` (includes SMART when checked), history `.csv`,
  written to Downloads with a timestamped name; an existing file
  is never overwritten. Copyable summary stays as before.
- **Threshold alerts, off by default**: turn them on in Settings
  (CPU / memory / temperature / disk % and battery-low %).
  Desktop notification via `notify-send` when present plus an
  in-app alert bar, 5-minute cooldown per kind. SMART `FAILED`
  is shown in red when checked.
- **Polling stops while the window is hidden** (minimized / other
  workspace) and resumes with an immediate reading when shown
  again. Pause/Resume and refresh interval 1/2/5/10 s as before.
- **Strict CSP** in `tauri.conf.json` and the page meta:
  `default-src 'self'`, no inline/remote scripts, IPC only.
- Search box filters the mounts / sensors / SMART lists.
- Pastel caramel chip icon, Cafe Caramel default, 10 themes,
  English default / Korean saved, name in title bar only,
  File/Edit/Tools/Help menu, progress status + done/failure
  notices, version in the footer.
- Settings: `~/.local/share/omasysteminfo/settings.json`
  (old files load; alerts default off).
- Target: Xubuntu 24.04, KDE, X11 (also builds on Arch).
  Optional: `smartmontools` for SMART, `libnotify-bin` for
  desktop alerts — both degrade to honest `n/a`/in-app only.

Check (v3 notes): bottom version was `omasysteminfo-v3 · v0.3.0`; mounts table lists `/` and your other disks;
battery/sensors show real values or `n/a`; press “Check SMART”;
export each of txt/json/csv and open them from Downloads;
minimize the window — readings stop — restore and they resume.

## Build

```sh
./build-appimage.sh --install-deps --install
```

## 한국어

BuffloALL 시스템 모듈에서 분리한 리눅스 실시간 시스템 정보예요.
**읽기 전용**이라 아무것도 바꾸지 않고 루트나 비밀번호도 필요
없어요. 이 컴퓨터가 보여주지 않는 값은 지어낸 숫자 대신 `n/a`예요.

- CPU 전체·코어별, 모델, 부하; 메모리·스왑; 네트워크 다운/업과
  누적량; 온도·GPU; 켜진 시간·호스트·OS·커널; 최근 그래프.
- **디스크는 statvfs(2) 시스템콜**로 읽어요 — `df` 외부 명령을
  실행하지 않아요. 루트 사용량과 함께 **마운트 표**에 실제
  마운트 전부(장치·종류·사용·사용 가능·%·읽기 전용 표시,
  가짜 파일시스템 제외)가 루트부터 나와요.
- **배터리** 카드: 용량 %·상태·건강·충전 횟수·전압. 배터리 없는
  데스크톱은 `n/a`예요.
- **센서**: hwmon 온도·팬 RPM·전압 전부(라벨 포함)와 thermal
  zone까지 보여줘요.
- **SMART**: “SMART 확인” 버튼을 눌렀을 때만 디스크마다
  `smartctl -H -A -i`를 한 번 실행해요(읽기 전용, **sudo 없음**).
  폴링에는 들어가지 않아요. smartctl이 없거나 권한이 없으면
  이유와 함께 `n/a`로 나와요.
- **내보내기**(파일 메뉴·요약 버튼): 요약 `.txt`, 스냅샷 `.json`
  (SMART 확인했으면 포함), 기록 `.csv`를 다운로드 폴더에 시간
  붙은 이름으로 저장하고, 기존 파일은 덮어쓰지 않아요.
- **임계값 알림은 기본 꺼짐**이에요. 설정에서 켜면 CPU·메모리·
  온도·디스크 %와 배터리 부족 %를 보고 데스크톱 알림
  (`notify-send` 있을 때)과 화면 알림 막대로 알려줘요.
  종류마다 5분 간격 제한이 있어요.
- **창이 숨겨지면 폴링이 멈추고**(최소화·다른 작업공간) 다시
  보이면 바로 읽고 이어서 봐요.
- **엄격한 CSP**가 `tauri.conf.json`과 페이지 메타에 들어 있어요.
- 검색 칸으로 마운트·센서·SMART 목록을 걸러 볼 수 있어요.
- 파스텔 카라멜 아이콘, 기본 Cafe Caramel, 테마 10종, 영어
  기본/한국어 저장, 이름은 타이틀바에만, 파일/편집/도구/도움말
  메뉴, 진행 상태와 완료·실패 알림, 하단 버전.
- 설정: `~/.local/share/omasysteminfo/settings.json`
  (옛 설정 파일도 그대로 읽히고, 알림은 기본 꺼짐).

omasysteminfo-v3 · v0.3.0
