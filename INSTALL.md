# Building & Running Dr.iPhone

## Requirements

- macOS 13 (Ventura) or newer
- Xcode 15 or newer (for the Swift 5.9 toolchain + SwiftUI)
- Homebrew

## 1. Install the real device-communication tools

Dr.iPhone does not reimplement USB/lockdown/restore protocols itself — it
drives the standard open-source tools:

```sh
brew install libimobiledevice libirecovery usbmuxd idevicerestore
```

Verify they're on your PATH:

```sh
ideviceinfo --version
irecovery -q   # exits non-zero with "no device" if nothing is in Recovery/DFU — that's expected
```

## 2. Open the project

Dr.iPhone ships as a **Swift Package**, not a hand-built `.xcodeproj` —
Xcode opens and runs packages natively, and this avoids the far more
common failure mode of a manually-typed `.pbxproj` silently corrupting.

```sh
open -a Xcode /path/to/DrIPhone/Package.swift
```

Xcode will resolve the package, show `DrIPhone` as a runnable scheme, and
you can hit **Run (⌘R)** directly. If you'd rather have a conventional
`.xcodeproj` wrapper (e.g. to add an app icon / entitlements file via
Xcode's GUI), use **File → New → Project from Existing Package** inside
Xcode, which generates one around this same source.

## 3. First run — permissions & pairing

- Connect an iPhone via USB (or over Wi-Fi sync if already paired).
- Unlock the iPhone. If this Mac hasn't paired with it before, tap **Trust
  This Computer** on the iPhone when prompted.
- Dr.iPhone polls `idevice_id -l` every 1.5s, so the Dashboard should pick
  up the device within a couple of seconds of the trust prompt being
  accepted.

## 4. Sandboxing / entitlements note

If you enable App Sandbox in Xcode's Signing & Capabilities tab (common
for eventual notarization/distribution), you'll need to turn off the
sandbox or add outgoing-network + USB entitlements, since Dr.iPhone
shells out to CLI tools and talks to `usbmuxd` over a local socket — a
fully sandboxed process can't do either. For local development/testing,
simplest is to leave App Sandbox off.

## 5. Firmware restore specifics

`idevicerestore` needs network access to reach Apple's TSS signing
servers and the IPSW you point it at locally. A full restore takes
several minutes and will reboot the device multiple times — don't
disconnect the cable mid-restore.

## Known gaps to expect on first real-device run

- Battery/diagnostic keys that recent iOS versions have locked down
  further than this was written against will show "Unavailable" rather
  than a number — that's the diagnostics engine being honest about what
  `ideviceinfo` actually returned, not a bug to silently patch over with
  a guess.
- `idevicerestore` version compatibility with the very latest iOS can lag
  behind Apple's releases by days-to-weeks, same as it does for every
  app built on it; if a restore fails immediately with a protocol-version
  error, check for an `idevicerestore` update (`brew upgrade idevicerestore`).
