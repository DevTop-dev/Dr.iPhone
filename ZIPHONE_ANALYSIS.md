# ZiPhone Repository Analysis

Source inspected: https://github.com/Zibri/ZiPhone (commit at time of review).

## What ZiPhone actually is

ZiPhone (2007–2008, by Zibri) is a **bootrom-level exploit tool** for the
original iPhone and iPhone 3G. Its payload files (`zibri.dat`, `igor.dat`,
`victor.dat`, `dfu.dat`, loaded in `ziphone.cpp` via `libibooter`) are custom
DFU-mode boot payloads that patch the device's boot chain in memory to
disable code-signature checks, which is what let it jailbreak the device and
remove SIM-carrier locks on that hardware generation.

- **License**: GPLv2 (`docs/license.txt`). No modification restrictions
  beyond GPL's copyleft/attribution terms.
- **Target hardware**: iPhone 2G / iPhone 3G only — pre-A4, pre-Secure
  Enclave silicon. The build instructions require Mac OS X 10.4/10.5 SDKs
  and disabling System Integrity Protection, i.e. an 18-year-old toolchain.
- **Mechanism**: the `igor`/`victor`/`zibri` payloads exploit a bootrom
  vulnerability that was patched by Apple in later bootroms. Every iPhone
  since has a completely different boot chain (LLB/iBoot chain-of-trust,
  Secure Enclave, SEP, Face ID/Touch ID key hierarchy). None of this code
  has a valid target on any iPhone sold in the last ~15 years.

## Why nothing from it goes into Dr.iPhone

1. **Not compatible with any modern device.** The payloads are
   hardware-specific exploit code for discontinued silicon. There's no
   "modernizing" a bootrom exploit for a chip generation it was never built
   for — it would have to be an entirely new exploit, which Dr.iPhone isn't
   in the business of shipping.
2. **Its core technique is exactly the category of thing this project is
   scoped to avoid.** A bootrom exploit that patches out code-signature
   checks to unlock/jailbreak a device *is* a security-bypass tool. That's
   true independent of compatibility — it's not a diagnostics or
   recovery technique, it's a defeat of the device's security model. Dr.iPhone's
   spec explicitly rules out implementing security bypasses, so this family
   of technique is out regardless of which hardware generation it targets.
3. **The legitimate parts (USB/DFU handling, GUI shell) are superseded.**
   The actually reusable ideas in ZiPhone — detecting DFU mode over USB,
   presenting device state in a GUI — are exactly what the current,
   actively-maintained `libimobiledevice` / `libirecovery` / `idevicerestore`
   projects do, properly, for every iPhone generation including current
   ones, without needing an exploit. Dr.iPhone builds on those instead (see
   below), which is both the compatible choice and the one that doesn't
   reproduce a bypass technique under a different name.

## What Dr.iPhone uses instead

- **`libimobiledevice`** (LGPL-2.1) — `ideviceinfo`, `idevicepair`,
  `idevicebackup2`, `ideviceinstaller`: the standard, maintained, Apple-
  protocol-compatible toolkit for talking to a paired/trusted iPhone over
  USB. This is what every legitimate third-party iPhone manager (iMazine-
  style tools, etc.) is actually built on.
- **`libirecovery` / `irecovery`** (LGPL-2.1) — detects and talks to a
  device that is already in Recovery or DFU mode over USB, using Apple's
  own recovery-mode USB protocol. It doesn't *put* the device into an
  unauthorized state or defeat any check — it just reads the state and
  can send signed data, the same thing Finder/iTunes do.
- **`idevicerestore`** (GPLv3) — performs a real firmware restore by
  talking to Apple's own TSS (signing) servers for a signed IPSW. If Apple's
  servers don't sign the requested firmware, the restore fails — exactly as
  it should. This is a *reimplementation of Apple's own restore protocol*,
  not a bypass of it.

None of ZiPhone's exploit payloads, bootrom code, or GPLv2 source is copied
into Dr.iPhone. Only the *idea* "there should be a DFU/Recovery detection
module" carries over, implemented from scratch against the current,
non-exploit tooling above.
