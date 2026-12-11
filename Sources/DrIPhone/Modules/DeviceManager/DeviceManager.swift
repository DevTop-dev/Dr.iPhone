import Foundation
import Combine

/// Module 1 — Device Manager.
///
/// Owns device discovery and the canonical `Device` state. It talks to the
/// real device through `ideviceinfo` / `idevicepair` (Module 2 handles raw
/// USB attach/detach notifications); nothing here is mocked. If no device
/// is connected, `connectedDevice` is nil — there is no placeholder device
/// shown in its place.
@MainActor
final class DeviceManager: ObservableObject {
    @Published private(set) var connectedDevice: Device?
    @Published private(set) var lastError: String?
    @Published private(set) var isRefreshing = false

    private let logger = AppLogger.shared

    /// Re-queries the currently connected device from scratch. Call this on
    /// USB attach events and when the user hits "Refresh".
    func refresh() {
        isRefreshing = true
        lastError = nil
        Task.detached(priority: .userInitiated) { [weak self] in
            let result = Self.queryDevice()
            await MainActor.run {
                guard let self else { return }
                switch result {
                case .success(let device):
                    self.connectedDevice = device
                case .failure(let error):
                    self.connectedDevice = nil
                    self.lastError = error.localizedDescription
                }
                self.isRefreshing = false
            }
        }
    }

    /// Runs on a background thread. Returns a fully-populated Device built
    /// only from real `ideviceinfo` key/value output, or a real error.
    nonisolated static func queryDevice() -> Result<Device, Error> {
        let udidResult = currentUDID()
        guard case .success(let udid) = udidResult else {
            if case .failure(let error) = udidResult { return .failure(error) }
            return .failure(ProcessRunner.RunError.binaryNotFound("ideviceinfo"))
        }

        var device = Device(id: udid)

        let keys: [(String, (inout Device, String) -> Void)] = [
            ("DeviceName", { $0.name = $1 }),
            ("ProductType", { $0.productType = $1 }),
            ("ProductVersion", { $0.iosVersion = $1 }),
            ("BuildVersion", { $0.buildVersion = $1 }),
            ("SerialNumber", { $0.serialNumber = $1 })
        ]
        for (key, assign) in keys {
            if let value = infoValue(udid: udid, key: key) {
                assign(&device, value)
            }
        }
        device.marketingName = DeviceCatalog.name(for: device.productType)

        if let totalStr = infoValue(udid: udid, key: "TotalDiskCapacity"),
           let total = Int64(totalStr) {
            device.storageCapacityBytes = total
        }
        if let availStr = infoValue(udid: udid, key: "AmountDataAvailable"),
           let avail = Int64(availStr) {
            device.storageAvailableBytes = avail
        }

        device.mode = .normal
        device.pairingState = pairingState(udid: udid)

        AppLogger.shared.log("Queried device \(udid): \(device.marketingName ?? device.productType ?? "unknown model"), iOS \(device.iosVersion ?? "?")")
        return .success(device)
    }

    nonisolated private static func currentUDID() -> Result<String, Error> {
        do {
            let output = try ProcessRunner.run(tool: "ideviceinfo", arguments: ["-k", "UniqueDeviceID"])
            AppLogger.shared.logCommand("ideviceinfo", arguments: ["-k", "UniqueDeviceID"], result: .success(output))
            let trimmed = output.stdout.trimmingCharacters(in: .whitespacesAndNewlines)
            if output.succeeded, !trimmed.isEmpty {
                return .success(trimmed)
            }
            return .failure(NSError(
                domain: "DrIPhone.DeviceManager", code: 1,
                userInfo: [NSLocalizedDescriptionKey: output.stderr.isEmpty
                    ? "No iPhone detected. Connect an iPhone via USB and tap Trust on the device if prompted."
                    : output.stderr]
            ))
        } catch {
            AppLogger.shared.logCommand("ideviceinfo", arguments: ["-k", "UniqueDeviceID"], result: .failure(error))
            return .failure(error)
        }
    }

    nonisolated private static func infoValue(udid: String, key: String) -> String? {
        guard let output = try? ProcessRunner.run(tool: "ideviceinfo", arguments: ["-u", udid, "-k", key]),
              output.succeeded else { return nil }
        let trimmed = output.stdout.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? nil : trimmed
    }

    nonisolated private static func pairingState(udid: String) -> Device.PairingState {
        guard let output = try? ProcessRunner.run(tool: "idevicepair", arguments: ["-u", udid, "validate"]) else {
            return .unknown
        }
        if output.succeeded { return .paired }
        if output.stdout.contains("PasswordProtected") || output.stderr.contains("PasswordProtected") {
            return .pairingDialogPending
        }
        return .notPaired
    }
}
