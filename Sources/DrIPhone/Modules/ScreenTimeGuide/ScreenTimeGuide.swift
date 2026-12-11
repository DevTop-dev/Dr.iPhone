import Foundation

/// Module 7 — Screen Time Guide.
///
/// This module is deliberately *informational only*. iOS does not expose
/// Screen Time passcode state, restriction configuration, or any way to
/// read/clear the Screen Time passcode to third-party desktop tools —
/// Apple keeps that entirely inside the Screen Time daemon on-device,
/// protected by the device passcode / Face ID / Touch ID. Dr.iPhone does
/// not attempt to work around that, so there is nothing here to "detect"
/// programmatically; what follows is accurate guidance toward Apple's own
/// supported recovery paths.
struct ScreenTimeGuidanceStep: Identifiable {
    let id = UUID()
    let title: String
    let detail: String
}

enum ScreenTimeGuide {

    static let forgottenScreenTimePasscode: [ScreenTimeGuidanceStep] = [
        ScreenTimeGuidanceStep(
            title: "Use Face ID / Touch ID / device passcode reset",
            detail: "On iOS 13.4+, go to Settings > Screen Time > Change Screen Time Passcode > " +
                    "Forgot Passcode?, then authenticate with the Apple ID that set the Screen Time " +
                    "passcode. This is Apple's own in-OS recovery flow — Dr.iPhone can't trigger it " +
                    "remotely, it has to be done on the device itself."
        ),
        ScreenTimeGuidanceStep(
            title: "No Apple ID recovery option available",
            detail: "If the Apple ID attached to Screen Time can't be recovered either, Apple's " +
                    "official guidance is that there is no way to bypass the Screen Time passcode " +
                    "without erasing the device. There is intentionally no backdoor — this is the " +
                    "same protection that stops someone else from turning off restrictions on a " +
                    "device that isn't theirs."
        ),
        ScreenTimeGuidanceStep(
            title: "Erase and restore as a last resort",
            detail: "Settings > General > Transfer or Reset iPhone > Erase All Content and Settings " +
                    "(or a restore via Finder/Dr.iPhone's Restore tab) removes Screen Time along with " +
                    "everything else, then restores from an iCloud/Finder backup made before the " +
                    "passcode was set, if one exists."
        ),
        ScreenTimeGuidanceStep(
            title: "If this is a family/managed device",
            detail: "A parent/guardian can remove Screen Time restrictions directly in the Family " +
                    "Sharing settings of their own Apple ID on their device, without touching the " +
                    "child's device passcode at all."
        ),
        ScreenTimeGuidanceStep(
            title: "If this is a work/school device",
            detail: "Restrictions set by MDM (Mobile Device Management) are managed by the " +
                    "organization's IT admin, not the on-device Screen Time passcode — contact them " +
                    "directly, as neither Apple nor Dr.iPhone can override an MDM profile."
        )
    ]

    /// Explicitly not implemented, and why — shown in the UI rather than a
    /// disabled/fake button.
    static let whatThisToolWillNeverDo = """
    Dr.iPhone will not read, guess, brute-force, or clear a Screen Time \
    passcode, and will not attempt to defeat Activation Lock. iOS does not \
    expose an API for any of that to desktop software, and implementing it \
    anyway would mean building an exploit — which is also how this kind of \
    feature ends up used to unlock other people's lost or stolen phones. \
    That's a hard line for this project, not a missing feature.
    """
}
