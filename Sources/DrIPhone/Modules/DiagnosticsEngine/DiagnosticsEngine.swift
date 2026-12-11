import Foundation

/// Module 6 — Diagnostics Engine.
///
/// Every value here comes from a real `ideviceinfo` / `idevicediagnostics`
/// query against the connected device. Fields iOS doesn't expose to
/// third-party tools (which, on recent iOS versions, is most raw battery-
/// health internals — Apple locked that down a few years ago) are reported
/// as `.unavailable(reason:)`, never filled in with a plausible-looking
/// number.
enum DiagnosticValue {
    case value(String)
    case unavailable(reason: String)
}

struct DiagnosticsReport {
    var batteryCurrentCapacityPercent: DiagnosticValue
    var batteryIsCharging: DiagnosticValue
    var storageTotal: DiagnosticValue
    var storageAvailable: DiagnosticValue
    var usbConnectionSpeed: DiagnosticValue
    var pairingStatus: DiagnosticValue
    var lockdowndReachable: DiagnosticValue
    var generatedAt: Date
}

enum DiagnosticsEngine {

    static func run(udid: String) -> DiagnosticsReport {
        let battery = batteryCapacity(udid: udid)
        let charging = batteryIsCharging(udid: udid)
        let total = diskValue(udid: udid, key: "TotalDiskCapacity")
        let available = diskValue(udid: udid, key: "AmountDataAvailable")
        let pairing = pairingStatus(udid: udid)
        let lockdownd = lockdowndReachable(udid: udid)

        return DiagnosticsReport(
            batteryCurrentCapacityPercent: battery,
            batteryIsCharging: charging,
            storageTotal: total,
            storageAvailable: available,
            usbConnectionSpeed: .unavailable(reason: "Not exposed by lockdownd over USB; only visible in System Information on the Mac side."),
            pairingStatus: pairing,
            lockdowndReachable: lockdownd,
            generatedAt: Date()
        )
    }

    private static func batteryCapacity(udid: String) -> DiagnosticValue {
        guard let output = try? ProcessRunner.run(
            tool: "ideviceinfo", arguments: ["-u", udid, "-q", "com.apple.mobile.battery", "-k", "BatteryCurrentCapacity"]
        ), output.succeeded else {
            return .unavailable(reason: "Device did not return battery capacity (requires iOS to grant the battery diagnostics domain).")
        }
        let trimmed = output.stdout.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? .unavailable(reason: "Empty response from device.") : .value("\(trimmed)%")
    }

    private static func batteryIsCharging(udid: String) -> DiagnosticValue {
        guard let output = try? ProcessRunner.run(
            tool: "ideviceinfo", arguments: ["-u", udid, "-q", "com.apple.mobile.battery", "-k", "BatteryIsCharging"]
        ), output.succeeded else {
            return .unavailable(reason: "Charging state not exposed for this device/iOS combination.")
        }
        let trimmed = output.stdout.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        if trimmed.isEmpty { return .unavailable(reason: "Empty response from device.") }
        return .value(trimmed == "true" ? "Charging" : "Not charging")
    }

    private static func diskValue(udid: String, key: String) -> DiagnosticValue {
        guard let output = try? ProcessRunner.run(tool: "ideviceinfo", arguments: ["-u", udid, "-k", key]),
              output.succeeded else {
            return .unavailable(reason: "Device did not return \(key).")
        }
        let trimmed = output.stdout.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let bytes = Int64(trimmed), bytes > 0 else {
            return .unavailable(reason: "Non-numeric response for \(key).")
        }
        let formatter = ByteCountFormatter()
        formatter.countStyle = .file
        return .value(formatter.string(fromByteCount: bytes))
    }

    private static func pairingStatus(udid: String) -> DiagnosticValue {
        guard let output = try? ProcessRunner.run(tool: "idevicepair", arguments: ["-u", udid, "validate"]) else {
            return .unavailable(reason: "idevicepair not installed.")
        }
        return output.succeeded
            ? .value("Paired & trusted")
            : .value("Not paired — unlock the device and tap Trust.")
    }

    private static func lockdowndReachable(udid: String) -> DiagnosticValue {
        guard let output = try? ProcessRunner.run(tool: "ideviceinfo", arguments: ["-u", udid, "-k", "DeviceName"]) else {
            return .unavailable(reason: "ideviceinfo not installed.")
        }
        return .value(output.succeeded ? "Reachable" : "Unreachable — check cable, trust prompt, or that the device is unlocked.")
    }
}
