import SwiftUI

struct SidebarView: View {
    @EnvironmentObject var appState: AppState

    var body: some View {
        List(selection: $appState.selectedSection) {
            Section("Dr.iPhone") {
                ForEach(SidebarSection.allCases) { section in
                    Label(section.rawValue, systemImage: section.symbol)
                        .tag(section)
                }
            }
        }
        .listStyle(.sidebar)
        .navigationSplitViewColumnWidth(min: 200, ideal: 220, max: 260)
        .safeAreaInset(edge: .bottom) {
            ConnectionStatusFooter()
                .padding(10)
        }
    }
}

private struct ConnectionStatusFooter: View {
    @EnvironmentObject var appState: AppState

    var body: some View {
        HStack(spacing: 8) {
            Circle()
                .fill(appState.deviceManager.connectedDevice != nil ? Color.green : Color.secondary.opacity(0.4))
                .frame(width: 8, height: 8)
            Text(appState.deviceManager.connectedDevice?.marketingName
                 ?? appState.deviceManager.connectedDevice?.productType
                 ?? "No device connected")
                .font(.caption)
                .foregroundStyle(.secondary)
                .lineLimit(1)
            Spacer()
            if appState.deviceManager.isRefreshing {
                ProgressView().controlSize(.small)
            }
        }
    }
}
