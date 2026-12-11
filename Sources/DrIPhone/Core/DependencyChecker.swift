import Foundation

/// Dr.iPhone does not vendor or reimplement the USB/device protocol itself —
/// it drives the real, maintained `libimobiledevice` / `libirecovery` /
/// `idevicerestore` command-line tools. This checks which are actually
/// installed so the UI can tell the user exactly what's missing instead of
/// failing silently or faking success.
struct DependencyStatus: Identifiable {
    let id = UUID()
    let tool: String
    let purpose: String
    let installed: Bool
    let path: String?
}

enum DependencyChecker {

    static let requiredTools: [(tool: String, purpose: String)] = [
        ("ideviceinfo", "Device identification & info (libimobiledevice)"),
        ("idevicepair", "Pairing / trust status (libimobiledevice)"),
        ("idevicebackup2", "Encrypted/plain backup & restore (libimobiledevice)"),
        ("ideviceinstaller", "Installed app listing (libimobiledevice)"),
        ("idevicediagnostics", "Battery & diagnostics queries (libimobiledevice)"),
        ("irecovery", "Recovery / DFU mode detection (libirecovery)"),
        ("idevicerestore", "Signed IPSW firmware restore (idevicerestore)")
    ]

    static func checkAll() -> [DependencyStatus] {
        requiredTools.map { entry in
            let path = ProcessRunner.resolveBinary(entry.tool)
            return DependencyStatus(
                tool: entry.tool,
                purpose: entry.purpose,
                installed: path != nil,
                path: path
            )
        }
    }

    static var installCommand: String {
        "brew install libimobiledevice libirecovery usbmuxd idevicerestore"
    }
}
