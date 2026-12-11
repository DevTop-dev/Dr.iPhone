import Foundation
import Combine

enum SidebarSection: String, CaseIterable, Identifiable {
    case dashboard = "Dashboard"
    case diagnostics = "Diagnostics"
    case backup = "Backup & Restore"
    case restore = "Firmware Restore"
    case recovery = "Recovery / DFU"
    case screenTime = "Screen Time"
    case security = "Security"
    case compatibility = "ZiPhone Analysis"
    case logs = "Logs"
    case settings = "Settings"

    var id: String { rawValue }

    var symbol: String {
        switch self {
        case .dashboard: return "square.grid.2x2"
        case .diagnostics: return "stethoscope"
        case .backup: return "externaldrive.badge.icloud"
        case .restore: return "arrow.triangle.2.circlepath"
        case .recovery: return "exclamationmark.triangle"
        case .screenTime: return "hourglass"
        case .security: return "lock.shield"
        case .compatibility: return "doc.text.magnifyingglass"
        case .logs: return "list.bullet.rectangle"
        case .settings: return "gearshape"
        }
    }
}

/// Top-level app state shared across all views. Owns the long-lived
/// managers so their state (and real background work) survives
/// navigation between sidebar sections.
@MainActor
final class AppState: ObservableObject {
    @Published var selectedSection: SidebarSection = .dashboard

    let deviceManager = DeviceManager()
    let usbManager = USBConnectionManager()
    let backupManager = BackupManager()
    let restoreManager = RestoreManager()
    let logger = AppLogger.shared

    @Published private(set) var dependencyStatuses: [DependencyStatus] = []
    @Published private(set) var recoveryMode: RecoveryMode = .none
    @Published private(set) var recoveryCheckError: String?

    private var cancellables = Set<AnyCancellable>()

    init() {
        dependencyStatuses = DependencyChecker.checkAll()

        usbManager.deviceAttached
            .receive(on: DispatchQueue.main)
            .sink { [weak self] udid in
                self?.logger.log("USB attach event: \(udid)")
                self?.deviceManager.refresh()
            }
            .store(in: &cancellables)

        usbManager.deviceDetached
            .receive(on: DispatchQueue.main)
            .sink { [weak self] udid in
                self?.logger.log("USB detach event: \(udid)")
                self?.deviceManager.refresh()
            }
            .store(in: &cancellables)

        usbManager.startMonitoring()
        deviceManager.refresh()
    }

    func refreshDependencies() {
        dependencyStatuses = DependencyChecker.checkAll()
    }

    func checkRecoveryMode() {
        switch RecoveryManager.detect() {
        case .success(let mode):
            recoveryMode = mode
            recoveryCheckError = nil
        case .failure(let error):
            recoveryCheckError = error.localizedDescription
        }
    }
}
