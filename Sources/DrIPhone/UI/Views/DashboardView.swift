import SwiftUI

struct DashboardView: View {
    @EnvironmentObject var appState: AppState

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                header

                if let device = appState.deviceManager.connectedDevice {
                    LazyVGrid(columns: [GridItem(.adaptive(minimum: 280), spacing: 16)], spacing: 16) {
                        InfoCard(title: "Device", systemImage: "iphone") {
                            KeyValueRow(key: "Model", value: device.marketingName ?? device.productType ?? "Unknown")
                            KeyValueRow(key: "Name", value: device.name ?? "—")
                            KeyValueRow(key: "iOS Version", value: device.iosVersion ?? "—")
                            KeyValueRow(key: "Build", value: device.buildVersion ?? "—")
                            KeyValueRow(key: "Serial", value: device.serialNumber ?? "—")
                        }

                        InfoCard(title: "Storage", systemImage: "internaldrive") {
                            if let total = device.storageCapacityBytes {
                                KeyValueRow(key: "Capacity", value: formatted(total))
                            } else {
                                KeyValueRow(key: "Capacity", value: "Unavailable")
                            }
                            if let available = device.storageAvailableBytes {
                                KeyValueRow(key: "Available", value: formatted(available))
                            } else {
                                KeyValueRow(key: "Available", value: "Unavailable")
                            }
                        }

                        InfoCard(title: "Connection", systemImage: "cable.connector") {
                            KeyValueRow(key: "Mode", value: device.mode.rawValue)
                            KeyValueRow(
                                key: "Pairing",
                                value: device.pairingState.rawValue,
                                valueColor: device.pairingState == .paired ? .green : .orange
                            )
                        }
                    }
                } else {
                    noDeviceState
                }

                if appState.dependencyStatuses.contains(where: { !$0.installed }) {
                    missingToolsBanner
                }
            }
            .padding(24)
        }
    }

    private var header: some View {
        HStack {
            VStack(alignment: .leading, spacing: 4) {
                Text("Dr.iPhone").font(.largeTitle.bold())
                Text("Real-time iPhone diagnostics, backup & recovery")
                    .foregroundStyle(.secondary)
            }
            Spacer()
            Button {
                appState.deviceManager.refresh()
            } label: {
                Label("Refresh", systemImage: "arrow.clockwise")
            }
            .buttonStyle(.borderedProminent)
        }
    }

    private var noDeviceState: some View {
        InfoCard(title: "No device connected", systemImage: "iphone.slash") {
            Text("Connect an iPhone via USB. If this is the first time connecting to this Mac, unlock the iPhone and tap **Trust** when prompted.")
                .foregroundStyle(.secondary)
            if let error = appState.deviceManager.lastError {
                Text(error).font(.caption).foregroundStyle(.orange)
            }
        }
    }

    private var missingToolsBanner: some View {
        InfoCard(title: "Missing command-line tools", systemImage: "exclamationmark.triangle.fill") {
            Text("Some features need libimobiledevice tools that aren't installed on this Mac.")
                .foregroundStyle(.secondary)
            Text(DependencyChecker.installCommand)
                .font(.system(.callout, design: .monospaced))
                .textSelection(.enabled)
                .padding(8)
                .background(.black.opacity(0.06), in: RoundedRectangle(cornerRadius: 6))
        }
    }

    private func formatted(_ bytes: Int64) -> String {
        let f = ByteCountFormatter()
        f.countStyle = .file
        return f.string(fromByteCount: bytes)
    }
}
