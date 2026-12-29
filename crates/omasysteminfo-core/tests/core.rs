use omasysteminfo_core::*;

#[test]
fn proc_parsing_original_rules() {
    let a = parse_cpu_stat("cpu  100 0 100 800 0 0 0 0 0 0\ncpu0 1 2 3 4 0 0 0 0 0 0\n").unwrap();
    let b = parse_cpu_stat("cpu  200 0 200 1600 0 0 0 0 0 0\n").unwrap();
    assert!((cpu_percent(a, b) - 20.0).abs() < 0.01);

    let lines = parse_cpu_lines(
        "cpu  100 0 100 800 0 0 0 0 0 0\ncpu0 50 0 50 400 0 0 0 0 0 0\ncpu1 50 0 50 400 0 0 0 0 0 0\nintr 1 2 3\n",
    );
    assert_eq!(lines.len(), 3);
    assert_eq!(lines[1].0, "cpu0");
    assert_eq!(lines[2].0, "cpu1");

    let (rx, tx) = parse_net_dev(
        "Inter-| Receive | Transmit\n face |bytes packets|bytes packets\n\
           lo: 1000 1 0 0 0 0 0 0 1000 1 0 0 0 0 0 0\n\
         eth0: 5000 1 0 0 0 0 0 0 3000 1 0 0 0 0 0 0\n",
    );
    assert_eq!((rx, tx), (5000, 3000)); // loopback excluded

    let (rd, wr) = parse_diskstats(
        "   8       0 sda 1 0 100 0 1 0 200 0 0 0 0\n   8       1 sda1 1 0 999 0 1 0 999 0 0 0 0\n\
         259       0 nvme0n1 1 0 300 0 1 0 400 0 0 0 0\n 259       1 nvme0n1p1 1 0 999 0 1 0 999 0 0 0 0\n",
    );
    assert_eq!((rd, wr), (400, 600)); // partitions not double-counted

    assert_eq!(parse_hwmon_temp("67500\n"), Some(67.5));
    assert_eq!(parse_hwmon_temp("0"), None);
    assert_eq!(parse_hwmon_temp("200000"), None);
}

#[test]
fn meminfo_full() {
    let m = parse_meminfo_full(
        "MemTotal:       16384000 kB\nMemAvailable:    8192000 kB\nBuffers:          512000 kB\nCached:          4096000 kB\nSwapTotal:       2097152 kB\nSwapFree:        1048576 kB\n",
    );
    assert!((m.total_mb - 16000.0).abs() < 1.0);
    assert!((m.used_mb - 8000.0).abs() < 1.0);
    assert!((m.pct - 50.0).abs() < 0.1);
    assert!((m.cached_mb - 4000.0).abs() < 1.0);
    assert!((m.swap_used_mb - 1024.0).abs() < 1.0);
}

#[test]
fn identity_parsing() {
    assert_eq!(
        parse_cpu_model("processor\t: 0\nmodel name\t: AMD Ryzen 7 5800X\n"),
        "AMD Ryzen 7 5800X"
    );
    assert_eq!(parse_cpu_model("Hardware\t: BCM2711\n"), "BCM2711");
    assert_eq!(parse_cpu_model(""), "");
    assert_eq!(
        parse_os_release("NAME=\"Xubuntu\"\nPRETTY_NAME=\"Xubuntu 24.04 LTS\"\n"),
        "Xubuntu 24.04 LTS"
    );
    assert_eq!(parse_loadavg("0.50 1.00 1.50 2/300 1234\n"), [0.5, 1.0, 1.5]);
    assert_eq!(parse_uptime("123456.78 999999.00\n"), 123456);
}

#[test]
fn df_and_gpu_parsing() {
    let (pct, total, used) = parse_df_root(
        "Filesystem     1024-blocks      Used Available Capacity Mounted on\n/dev/nvme0n1p2  524288000 262144000 262144000      50% /\n",
    );
    assert!((pct - 50.0).abs() < 0.01);
    assert!((total - 500.0).abs() < 0.1);
    assert!((used - 250.0).abs() < 0.1);
    assert_eq!(parse_df_root("garbage"), (0.0, 0.0, 0.0));

    let (util, name, temp) = parse_nvidia_smi("37, 61, NVIDIA GeForce RTX 4070\n");
    assert_eq!(util, Some(37.0));
    assert_eq!(name.as_deref(), Some("NVIDIA GeForce RTX 4070"));
    assert_eq!(temp, Some(61.0));
    assert_eq!(parse_nvidia_smi(""), (None, None, None));
}

#[test]
fn settings_normalized() {
    let s = Settings { theme: "".into(), lang: "fr".into(), refresh_sec: 999, ..Default::default() }.normalized();
    assert_eq!(s.theme, "caramel");
    assert_eq!(s.lang, "en");
    assert_eq!(s.refresh_sec, 30);
    let s = Settings { theme: "navy".into(), lang: "ko".into(), refresh_sec: 0, ..Default::default() }.normalized();
    assert_eq!(s.refresh_sec, 1);
    // Old / partial settings files still load.
    let s: Settings = serde_json::from_str(r#"{"theme":"lavender","lang":"ko"}"#).unwrap();
    assert_eq!(s.refresh_sec, 1);
}

#[test]
fn child_env_cleaning() {
    let cleaned = clean_child_env(vec![
        ("APPDIR".into(), "/tmp/.mount_x".into()),
        ("LD_LIBRARY_PATH".into(), "/tmp/.mount_x/lib:/usr/lib".into()),
        ("PATH".into(), "/tmp/.mount_x/bin".into()),
        ("HOME".into(), "/home/z".into()),
    ]);
    assert!(!cleaned.iter().any(|(k, _)| k == "APPDIR"));
    assert!(cleaned.contains(&("LD_LIBRARY_PATH".into(), "/usr/lib".into())));
    assert!(cleaned.contains(&("PATH".into(), "/usr/local/bin:/usr/bin:/bin".into())));
    assert!(cleaned.contains(&("HOME".into(), "/home/z".into())));
}

#[test]
fn summary_and_uptime_format() {
    assert_eq!(fmt_uptime(90), "1m");
    assert_eq!(fmt_uptime(3 * 3600 + 25 * 60), "3h 25m");
    assert_eq!(fmt_uptime(2 * 86400 + 5 * 3600 + 7 * 60), "2d 5h 7m");

    let mut s = Snapshot {
        hostname: "br".into(),
        os_name: "Xubuntu 24.04 LTS".into(),
        kernel: "6.8.0".into(),
        cpu_model: "AMD Ryzen 7".into(),
        cpu_cores: 8,
        cpu_pct: 23.4,
        load: [0.5, 0.6, 0.7],
        disk_pct: 50.0,
        disk_total_gb: 500.0,
        disk_used_gb: 250.0,
        net_down_mbps: 12.3,
        net_up_mbps: 1.2,
        uptime_sec: 90061,
        ..Default::default()
    };
    s.mem.total_mb = 32768.0;
    s.mem.used_mb = 16384.0;
    s.mem.pct = 50.0;
    let text = summary_text(&s);
    assert!(text.contains("CPU: 23%"), "{text}");
    assert!(text.contains("Memory: 50%"), "{text}");
    assert!(text.contains("Temperature: n/a (no sensor)"), "{text}");
    assert!(text.contains("GPU: n/a"), "{text}");
    assert!(text.contains("Uptime: 1d 1h 1m"), "{text}");
}

#[test]
fn real_sampler_reads_this_machine() {
    let mut s = Sampler::new();
    let _first = s.snapshot();
    std::thread::sleep(std::time::Duration::from_millis(1100));
    let snap = s.snapshot();
    assert!(snap.mem.total_mb > 0.0, "memory read failed");
    assert!(snap.cpu_pct >= 0.0 && snap.cpu_pct <= 100.0);
    assert_eq!(snap.cpu_per_core.len(), snap.cpu_cores);
    assert!(snap.cpu_cores >= 1);
    assert!(snap.uptime_sec > 0);
    assert!(snap.disk_total_gb > 0.0, "statvfs read failed");
    assert!(!snap.mounts.is_empty(), "mounts empty");
    if snap.mounts.iter().any(|m| m.mountpoint == "/") { assert_eq!(snap.mounts[0].mountpoint, "/"); }
    println!(
        "host={} os={} cpu={} {:.1}% cores={} mem={:.1}% disk={:.0}% net={:.1}/{:.1}Mbps temp={:?} gpu={:?} up={}",
        snap.hostname, snap.os_name, snap.cpu_model, snap.cpu_pct, snap.cpu_cores,
        snap.mem.pct, snap.disk_pct, snap.net_down_mbps, snap.net_up_mbps,
        snap.temp_c, snap.gpu_name, fmt_uptime(snap.uptime_sec)
    );
}


#[test]
fn v3_mounts_battery_sensors_smart_parsing() {
    let mounts = parse_mounts(
        "/dev/nvme0n1p2 / ext4 rw,relatime 0 0\n\
         proc /proc proc rw 0 0\n\
         /dev/sda1 /media/My\\040Disk vfat ro 0 0\n\
         tmpfs /run/user/1000 tmpfs rw 0 0\n\
         /dev/nvme0n1p2 / ext4 rw 0 0\n",
    );
    assert_eq!(mounts.len(), 3);
    assert_eq!(mounts[1].1, "/media/My Disk");
    assert!(mounts[1].3); // read-only
    // statvfs on a real path, and failure stays None.
    let (pct, total, used, avail) = statvfs_usage("/").unwrap();
    assert!(total > 0.0 && used >= 0.0 && avail >= 0.0 && (0.0..=100.0).contains(&pct));
    assert!(statvfs_usage("/no/such/path/xyz").is_none());

    let b = battery_from_files("BAT0", |f| match f {
        "capacity" => "73\n".into(),
        "status" => "Discharging\n".into(),
        "health" => "Good\n".into(),
        "cycle_count" => "212\n".into(),
        "voltage_now" => "11400000\n".into(),
        "model_name" => "LGC".into(),
        _ => String::new(),
    });
    assert_eq!(b.capacity_pct, Some(73.0));
    assert_eq!(b.cycle_count, Some(212));
    assert!((b.voltage_v.unwrap() - 11.4).abs() < 0.01);
    let empty = battery_from_files("BAT1", |_| String::new());
    assert_eq!(empty.capacity_pct, None); // never invented

    let ata = parse_smartctl("/dev/sda",
        "Device Model:     Samsung SSD 870\n\
         SMART overall-health self-assessment test result: PASSED\n\
           9 Power_On_Hours          0x0032   099   099   000    Old_age   Always       -       12345\n\
         194 Temperature_Celsius     0x0022   064   048   000    Old_age   Always       -       36\n");
    assert_eq!(ata.health, "PASSED");
    assert_eq!(ata.model, "Samsung SSD 870");
    assert_eq!(ata.power_on_hours, Some(12345));
    assert_eq!(ata.temp_c, Some(36.0));
    let nvme = parse_smartctl("/dev/nvme0n1",
        "Model Number:                       WD Black SN850\n\
         SMART overall-health self-assessment test result: PASSED\n\
         Temperature:                        41 Celsius\n\
         Power On Hours:                     1,234\n");
    assert_eq!(nvme.temp_c, Some(41.0));
    assert_eq!(nvme.power_on_hours, Some(1234));
    let none = parse_smartctl("/dev/sdb", "Permission denied\n");
    assert_eq!(none.health, "n/a");
    assert!(!none.note.is_empty());
}

#[test]
fn v3_alert_settings_default_off_and_clamped() {
    // Old settings file: alerts off, thresholds defaulted.
    let s: Settings = serde_json::from_str(r#"{"theme":"navy","lang":"ko","refresh_sec":2}"#).unwrap();
    assert!(!s.alerts_enabled);
    assert_eq!(s.cpu_alert_pct, 90.0);
    assert_eq!(s.battery_alert_pct, 20.0);
    let s = Settings { cpu_alert_pct: 500.0, temp_alert_c: 1.0, battery_alert_pct: 0.0,
        ..Default::default() }.normalized();
    assert_eq!(s.cpu_alert_pct, 100.0);
    assert_eq!(s.temp_alert_c, 40.0);
    assert_eq!(s.battery_alert_pct, 5.0);
}

#[test]
fn ram_top10_pss_grouping_and_fallback() {
    // smaps_rollup: Pss_Anon 등과 헷갈리지 않고 정확히 Pss:/Rss:만 읽는다
    let (pss, rss) = parse_smaps_rollup(
        "Rss:              204800 kB\nPss:              102400 kB\nPss_Anon:          51200 kB\nPss_File:          51200 kB\n");
    assert_eq!(pss, Some(102400.0));
    assert_eq!(rss, Some(204800.0));

    // 가짜 /proc: 같은 실행파일 2개(PSS 합산) + smaps 없는 1개(RSS 대체) + 커널 스레드 제외
    let root = std::env::temp_dir().join(format!("oma-ramtop-test-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&root);
    std::fs::create_dir_all(&root).unwrap();
    std::fs::write(root.join("meminfo"),
        "MemTotal:       16777216 kB\nMemAvailable:    8388608 kB\nCached:          2097152 kB\n").unwrap();
    let mk = |pid: &str, name: &str, rss_kb: u64, smaps: Option<&str>, exe: Option<&str>| {
        let d = root.join(pid);
        std::fs::create_dir_all(&d).unwrap();
        std::fs::write(d.join("status"), format!("Name:\t{name}\nVmRSS:\t{rss_kb} kB\n")).unwrap();
        if let Some(s) = smaps { std::fs::write(d.join("smaps_rollup"), s).unwrap(); }
        if let Some(e) = exe {
            #[cfg(unix)]
            std::os::unix::fs::symlink(e, d.join("exe")).unwrap();
        }
    };
    mk("101", "chrome", 204800, Some("Rss: 204800 kB\nPss: 102400 kB\n"), Some("/usr/bin/chrome"));
    mk("102", "chrome", 204800, Some("Rss: 204800 kB\nPss: 102400 kB\n"), Some("/usr/bin/chrome"));
    mk("103", "other", 51200, None, Some("/usr/bin/other"));
    mk("2", "kthreadd", 0, None, None);
    let top = read_ram_top_from(&root, 10);
    let _ = std::fs::remove_dir_all(&root);
    assert_eq!(top.entries.len(), 2);
    assert_eq!(top.entries[0].name, "chrome");
    assert_eq!(top.entries[0].count, 2);
    assert!((top.entries[0].pss_mb - 200.0).abs() < 0.1, "PSS 합산 {}", top.entries[0].pss_mb);
    assert!((top.entries[0].rss_mb - 400.0).abs() < 0.1);
    assert_eq!(top.entries[1].fallback, 1);
    assert!((top.entries[1].pss_mb - 50.0).abs() < 0.1);
    assert_eq!(top.measured_processes, 2);
    assert_eq!(top.fallback_processes, 1);
    assert!((top.used_mb - 8192.0).abs() < 1.0);
}

#[test]
fn reclaim_units_every_10_minutes() {
    let timer = reclaim_timer_unit();
    assert!(timer.contains("OnUnitActiveSec=10min"), "{timer}");
    assert!(timer.contains("OnBootSec=10min"));
    assert!(timer.contains("WantedBy=timers.target"));
    let svc = reclaim_service_unit();
    assert!(svc.contains("Type=oneshot"));
    assert!(svc.contains(RECLAIM_SCRIPT_PATH));
    let script = reclaim_script();
    assert!(script.contains("sync"));
    assert!(script.contains("echo 3 > /proc/sys/vm/drop_caches"));
    let (last, next) = parse_timer_show(
        "LastTriggerUSec=Tue 2026-12-29 12:00:00 KST\nNextElapseUSecRealtime=Tue 2026-12-29 12:10:00 KST\n");
    assert!(last.contains("12:00:00") && next.contains("12:10:00"));
    let (last, next) = parse_timer_show("LastTriggerUSec=n/a\nNextElapseUSecRealtime=n/a\n");
    assert!(last.is_empty() && next.is_empty());
}
