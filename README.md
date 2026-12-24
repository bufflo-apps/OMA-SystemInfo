# OMA-SystemInfo

![OMA-SystemInfo screenshot](docs/screenshot.png)

## v1 (0.2.0) — live system info, read-only

Split from the BuffloALL v11 system module (`crates/system-core`):
the same measurement parsers and rules, without the process list
and without every action. **Read-only** — it never kills programs,
drops caches, blocks anything or changes a setting, and needs no
root or password.

- CPU: total % and per-core bars, model, core count, load average
  1/5/15 (`/proc/stat`, `/proc/cpuinfo`, `/proc/loadavg`).
- Memory: used % and GB, available, cache, swap used/total
  (`/proc/meminfo`, used = total − MemAvailable, original rule).
- Disk: root filesystem used % and GB (`df -P -k /`) plus whole-disk
  read/write MB/s (`/proc/diskstats`, partitions not double-counted).
- Network: download/upload Mbps and totals since boot
  (`/proc/net/dev`, loopback excluded).
- Temperature: hwmon sensor with the original priority
  (coretemp/k10temp/zenpower/cpu_thermal, then acpitz), falling back
  to GPU temperature. No sensor → honestly `n/a`.
- GPU: NVIDIA via `nvidia-smi`, AMD via sysfs `gpu_busy_percent`
  (cached 2 s). Anything else (many Intel iGPUs) → honestly `n/a`.
- Uptime, hostname, OS name, kernel.
- CPU/memory graph of recent readings, refresh interval setting
  (1/2/5/10 s, saved), Pause/Resume, Refresh now. Reading the
  counters on that interval while the window is open is the monitor
  itself; nothing else runs on its own.
- Copyable summary: a plain-text block (same text in the box and on
  the clipboard) for pasting into a message or a bug report.
  Missing sensors are `n/a`, never a made-up number.
- Pastel caramel chip icon (no face-like elements), Cafe Caramel
  theme by default, 10 themes (Black, Dark Green, Navy, Dark Gray,
  Cafe Caramel, Light Gray, Slate Blue, Beige Pink, Lavender,
  Clean White), English by default / Korean saved, program name in
  the title bar only, File/Edit/Tools/Help menu, progress status +
  done/failure notices, version in the footer.
- Settings: `~/.local/share/omasysteminfo/settings.json`.
- Target: Xubuntu 24.04, KDE, X11 (also builds on Arch).

Check: bottom version `omasysteminfo-v2 · v0.2.0`; CPU/memory move
every second and the per-core bars follow; change the refresh
interval to 5s and watch the footer; press Copy summary and paste
somewhere; on a machine without a temperature/GPU source those
cards say `n/a` instead of a number.

## Build

```sh
./build-appimage.sh --install-deps --install
```

## 한국어

BuffloALL v11 시스템 모듈에서 분리했습니다. 측정 파서와 규칙은
원본 그대로이고, 프로세스 목록과 모든 실행 기능(종료·캐시 비우기·
차단 등)은 뺐습니다. **읽기 전용**이라 아무것도 바꾸지 않고,
루트나 비밀번호도 필요 없습니다.

- CPU: 전체 %와 코어별 막대, 모델, 코어 수, 부하 평균 1/5/15.
- 메모리: 사용 %와 GB, 사용 가능, 캐시, 스왑 사용/전체
  (사용량 = 전체 − MemAvailable, 원본 규칙).
- 디스크: 루트 파일시스템 사용 %와 GB, 전체 디스크 읽기/쓰기
  MB/s (파티션 중복 계산 없음).
- 네트워크: 다운/업 Mbps와 부팅 후 누적량 (루프백 제외).
- 온도: hwmon 센서(원본 우선순위), 없으면 GPU 온도, 그것도
  없으면 정직하게 `n/a`.
- GPU: NVIDIA는 `nvidia-smi`, AMD는 sysfs. 그 외(많은 인텔
  내장 그래픽)는 `n/a`.
- 켜진 시간, 호스트 이름, OS 이름, 커널.
- CPU/메모리 최근 그래프, 새로고침 간격 설정(1/2/5/10초, 저장),
  일시정지/계속 보기, 지금 새로고침. 창이 열려 있는 동안 그
  간격으로 카운터를 읽는 것이 모니터 자체이며, 그 외에는 아무것도
  저절로 실행되지 않습니다.
- 복사 가능한 요약: 상자 안 내용과 클립보드 내용이 같은 텍스트라
  메시지나 오류 보고에 그대로 붙여넣을 수 있습니다. 없는 센서는
  지어낸 숫자 대신 `n/a`입니다.
- 파스텔 카라멜 칩 아이콘(동물 얼굴 요소 없음), 기본 Cafe
  Caramel, 테마 10종, 영어 기본/한국어 저장, 이름은 타이틀바에만,
  파일/편집/도구/도움말 메뉴, 진행 상태와 완료·실패 알림, 하단 버전.
- 설정: `~/.local/share/omasysteminfo/settings.json`.

omasysteminfo-v2 · v0.2.0
