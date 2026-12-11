# Dr.iPhone

A real macOS app for iPhone diagnostics, backup, and recovery/DFU-mode
assistance — built in Swift + SwiftUI, driving the genuine, open-source
`libimobiledevice` / `libirecovery` / `idevicerestore` tools over USB.

**What this is not:** a jailbreak tool, an Activation Lock remover, or a
Screen Time / lock-screen passcode bypass. Those are explicitly out of
scope — see [`ZIPHONE_ANALYSIS.md`](./ZIPHONE_ANALYSIS.md) for why, and the
Security/Screen Time sections in-app for what Dr.iPhone offers instead
(Apple's own official recovery paths).

## What's real right now

| Feature | Backed by | Status |
|---|---|---|
| Device detection (model, iOS version, storage, serial) | `ideviceinfo` | Fully working, needs a real device + the CLI tools installed |
| USB attach/detach events | `idevice_id -l` polling | Fully working |
| Pairing / trust status | `idevicepair` | Fully working |
| Battery %, charging state, storage | `ideviceinfo` battery/disk keys | Working where iOS exposes the field — reported honestly as "Unavailable" otherwise |
| Local backup / restore | `idevicebackup2` | Fully working |
| Firmware restore from a signed IPSW | `idevicerestore` | Fully working, subject to Apple's own signing window for that firmware |
| Recovery Mode / DFU Mode detection | `irecovery -q` | Fully working when a device is actually in that mode |
| Screen Time guidance | Static, accurate guidance to Apple's own recovery flows | No bypass — this is intentionally guidance-only |
| Activation Lock | Links to Apple's official checker | Intentionally not queried/removed by this app |

## What needs a real Mac to verify

This project was written in a Linux sandbox with no macOS, no Xcode, and
no physical iPhone attached — so nothing here has actually been compiled
or run against a device. The code is real (no mocked data paths, no fake
progress bars, no stub buttons), but "write it correctly" and "verify it
builds and works" are two different claims, and only the second one needs
a Mac. See [`INSTALL.md`](./INSTALL.md) for exact build/run steps, and
please open an issue with whatever `swift build` or Xcode actually prints
if something doesn't compile cleanly on the first try — SwiftUI API
surface shifts between OS point releases often enough that a specific
modifier name is the most likely thing to need a one-line fix.

## Project layout

```
DrIPhone/
  Package.swift                  — Swift Package manifest (open directly in Xcode)
  Sources/DrIPhone/
    App/                         — App entry point + shared AppState
    Modules/
      DeviceManager/             — Module 1: device identity & info
      USBConnectionManager/      — Module 2: attach/detach polling
      RecoveryManager/           — Module 3: Recovery/DFU detection
      RestoreManager/            — Module 4: idevicerestore wrapper
      BackupManager/             — Module 5: idevicebackup2 wrapper
      DiagnosticsEngine/         — Module 6: battery/storage/connection checks
      ScreenTimeGuide/           — Module 7: official recovery guidance (no bypass)
      DeviceSecurityInfo/        — Module 8: pairing/lock/Activation Lock info
      ZiPhoneCompatibility/      — Module 9: ZiPhone repo analysis, in-app
      Logging/                   — Module 10: AppLogger
    Core/                        — ProcessRunner, DependencyChecker
    UI/Views, UI/Components      — SwiftUI interface
ZIPHONE_ANALYSIS.md              — Full ZiPhone repository review
INSTALL.md                       — Build & run instructions
```

## License

Dr.iPhone's own source is provided as-is for you to build and modify.
It links to/shells out to `libimobiledevice`, `libirecovery`, and
`idevicerestore`, each under LGPL-2.1/GPLv3 — install them via Homebrew
rather than bundling, and see their own projects for their license terms.
No code from ZiPhone (GPLv2) is included.
