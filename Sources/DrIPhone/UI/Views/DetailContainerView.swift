import SwiftUI

struct DetailContainerView: View {
    @EnvironmentObject var appState: AppState

    var body: some View {
        Group {
            switch appState.selectedSection {
            case .dashboard: DashboardView()
            case .diagnostics: DiagnosticsView()
            case .backup: BackupView()
            case .restore: RestoreView()
            case .recovery: RecoveryView()
            case .screenTime: ScreenTimeView()
            case .security: SecurityView()
            case .compatibility: CompatibilityView()
            case .logs: LogsView()
            case .settings: SettingsView()
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .animation(.easeInOut(duration: 0.18), value: appState.selectedSection)
        .navigationTitle(appState.selectedSection.rawValue)
    }
}
