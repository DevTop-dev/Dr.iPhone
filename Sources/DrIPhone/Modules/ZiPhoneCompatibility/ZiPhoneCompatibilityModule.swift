import Foundation

/// Module 9 — ZiPhone Compatibility Module.
///
/// Required by the project brief to document the investigation of
/// github.com/Zibri/ZiPhone and report compatibility status. See
/// ZIPHONE_ANALYSIS.md at the repo root for the full writeup. In short:
/// ZiPhone is an 18-year-old bootrom exploit for the iPhone 2G/3G only,
/// under GPLv2, and its core mechanism (patching out code-signature
/// checks) is the exact category of security bypass this app does not
/// implement, on top of being hardware-incompatible with every iPhone
/// sold since. Nothing from it is integrated — this module exists so
/// that fact is visible and explained in the running app rather than
/// silently dropped.
struct CompatibilityFinding: Identifiable {
    let id = UUID()
    let component: String
    let verdict: String
    let reason: String
}

enum ZiPhoneCompatibilityModule {
    static let repositoryURL = "https://github.com/Zibri/ZiPhone"
    static let license = "GPLv2 (docs/license.txt)"

    static let findings: [CompatibilityFinding] = [
        CompatibilityFinding(
            component: "DFU boot payloads (zibri.dat / igor.dat / victor.dat / dfu.dat)",
            verdict: "Not integrated — incompatible",
            reason: "Hand-crafted exploit payloads for the iPhone 2G/3G bootrom only. There is no " +
                    "version of these compatible with any A4-or-later device (Secure Enclave, SEP, " +
                    "current chain-of-trust); they simply don't address any current hardware."
        ),
        CompatibilityFinding(
            component: "Code-signature bypass technique (libibooter)",
            verdict: "Not integrated — out of scope by design",
            reason: "This is a security-bypass technique by definition, independent of which chip " +
                    "it targets. Dr.iPhone's brief explicitly excludes implementing bypasses, so this " +
                    "wouldn't be ported even if a modern equivalent existed."
        ),
        CompatibilityFinding(
            component: "DFU/Recovery USB detection concept",
            verdict: "Reimplemented, not ported",
            reason: "The underlying idea (talk to a device in DFU/Recovery over USB) is legitimate " +
                    "and used here — but via the current, maintained libirecovery/irecovery tooling " +
                    "(RecoveryManager module), written fresh against Apple's present-day recovery " +
                    "protocol rather than adapted from ZiPhone's 2008-era C++."
        ),
        CompatibilityFinding(
            component: "GUI shell (gui-mac, gui-gtk)",
            verdict: "Not reused",
            reason: "Carbon/GTK-era interface code for OS X 10.4/10.5. Dr.iPhone's SwiftUI interface " +
                    "is written from scratch against current AppKit/SwiftUI, which also makes the " +
                    "dark/light mode and animation requirements straightforward in a way the old " +
                    "toolkits weren't built for."
        )
    ]
}
