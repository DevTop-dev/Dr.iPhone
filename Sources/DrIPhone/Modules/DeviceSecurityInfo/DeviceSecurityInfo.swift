import Foundation

/// Module 8 — Device Information / Security.
///
/// Surfaces the pairing/trust relationship between this Mac and the
/// device — the only "lock" state actually visible to lockdownd over USB.
/// Whether the iPhone's *lock screen* itself is passcode-locked is not
/// exposed to desktop tools at all (by design — see ScreenTimeGuide for
/// why that's not something this app tries to work around), so that field
/// is always reported honestly as unavailable rather than guessed from
/// side channels.
struct SecuritySnapshot {
    let pairingState: Device.PairingState
    let lockScreenState: DiagnosticValue
    let activationLockNote: String
    let recoveryGuidance: [ScreenTimeGuidanceStep]
}

enum DeviceSecurityInfo {

    static func snapshot(for device: Device) -> SecuritySnapshot {
        SecuritySnapshot(
            pairingState: device.pairingState,
            lockScreenState: .unavailable(
                reason: "iOS does not expose passcode/Face ID lock-screen state to USB-connected desktop tools. This is intentional on Apple's part, not a gap Dr.iPhone works around."
            ),
            activationLockNote:
                "Activation Lock status can only be checked through Apple's own " +
                "\"Check Activation Lock Status\" page (checkcoverage.apple.com) using the " +
                "device's serial number — Dr.iPhone links to that rather than querying it " +
                "itself, since there is no legitimate way to remove Activation Lock from a " +
                "device that isn't tied to your own Apple ID.",
            recoveryGuidance: [
                ScreenTimeGuidanceStep(
                    title: "Forgot your device passcode?",
                    detail: "Use Apple's official \"If you forgot your iPhone passcode\" flow: " +
                            "put the device in Recovery Mode and restore via Finder (or Dr.iPhone's " +
                            "Restore tab), then set up as new or restore from an iCloud/Finder backup."
                ),
                ScreenTimeGuidanceStep(
                    title: "Device shows \"iPhone is disabled\"",
                    detail: "After too many failed passcode attempts, iOS enforces a cooldown and, " +
                            "eventually, requires a full erase via Recovery Mode. There's no " +
                            "passcode-attempt counter Dr.iPhone can reset — that's deliberate, " +
                            "it's the brute-force protection working as intended."
                )
            ]
        )
    }
}
