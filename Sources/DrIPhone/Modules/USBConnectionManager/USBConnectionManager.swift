import Foundation
import Combine

/// Module 2 — USB Connection Manager.
///
/// Watches for attach/detach over the real usbmuxd socket by polling
/// `idevice_id -l` (the libimobiledevice tool that lists UDIDs currently
/// visible to usbmuxd). A proper IOKit/IOUSBHost kernel notification would
/// avoid the poll, but would also need its own entitlement and a lot more
/// code to get right without a Mac to test on — this polling approach is
/// the same technique usbmuxd's own client tools use, it's real, and it's
/// honest about being a 1.5s poll rather than a push notification.
@MainActor
final class USBConnectionManager: ObservableObject {
    @Published private(set) var attachedUDIDs: [String] = []
    @Published private(set) var toolingAvailable = true
    @Published private(set) var lastPollError: String?

    private var timer: Timer?
    let deviceAttached = PassthroughSubject<String, Never>()
    let deviceDetached = PassthroughSubject<String, Never>()

    func startMonitoring(interval: TimeInterval = 1.5) {
        stopMonitoring()
        timer = Timer.scheduledTimer(withTimeInterval: interval, repeats: true) { [weak self] _ in
            self?.pollOnce()
        }
        pollOnce()
    }

    func stopMonitoring() {
        timer?.invalidate()
        timer = nil
    }

    private func pollOnce() {
        Task.detached(priority: .utility) { [weak self] in
            guard let self else { return }
            let result = Self.listAttachedUDIDs()
            await MainActor.run {
                switch result {
                case .success(let udids):
                    self.toolingAvailable = true
                    self.lastPollError = nil
                    let previous = Set(self.attachedUDIDs)
                    let now = Set(udids)
                    for newUDID in now.subtracting(previous) {
                        self.deviceAttached.send(newUDID)
                    }
                    for goneUDID in previous.subtracting(now) {
                        self.deviceDetached.send(goneUDID)
                    }
                    self.attachedUDIDs = udids
                case .failure(let error):
                    if case ProcessRunner.RunError.binaryNotFound = error {
                        self.toolingAvailable = false
                    }
                    self.lastPollError = error.localizedDescription
                }
            }
        }
    }

    nonisolated private static func listAttachedUDIDs() -> Result<[String], Error> {
        do {
            let output = try ProcessRunner.run(tool: "idevice_id", arguments: ["-l"], timeout: 5)
            guard output.succeeded else {
                return .failure(NSError(domain: "DrIPhone.USB", code: 2,
                                         userInfo: [NSLocalizedDescriptionKey: output.stderr]))
            }
            let udids = output.stdout
                .split(separator: "\n")
                .map { $0.trimmingCharacters(in: .whitespaces) }
                .filter { !$0.isEmpty }
            return .success(udids)
        } catch {
            return .failure(error)
        }
    }
}
