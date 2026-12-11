import SwiftUI

struct DiagnosticsView: View {
    @EnvironmentObject var appState: AppState
    @State private var report: DiagnosticsReport?
    @State private var isRunning = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                HStack {
                    Text("Diagnostics").font(.largeTitle.bold())
                    Spacer()
                    Button {
                        runDiagnostics()
                    } label: {
                        if isRunning {
                            ProgressView().controlSize(.small)
                        } else {
                            Label("Run Diagnostics", systemImage: "stethoscope")
                        }
                    }
                    .buttonStyle(.borderedProminent)
                    .disabled(appState.deviceManager.connectedDevice == nil || isRunning)
                }

                if appState.deviceManager.connectedDevice == nil {
                    InfoCard(title: "No device connected", systemImage: "iphone.slash") {
                        Text("Connect an iPhone to run real diagnostics queries against it.")
                            .foregroundStyle(.secondary)
                    }
                } else if let report {
                    resultGrid(report)
                } else {
                    InfoCard(title: "Ready", systemImage: "waveform.path.ecg") {
                        Text("Tap Run Diagnostics to query battery, storage, and connection health directly from the device.")
                            .foregroundStyle(.secondary)
                    }
                }
            }
            .padding(24)
        }
    }

    private func resultGrid(_ report: DiagnosticsReport) -> some View {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 280), spacing: 16)], spacing: 16) {
            diagnosticCard("Battery", "battery.75", [
                ("Capacity", report.batteryCurrentCapacityPercent),
                ("Charging", report.batteryIsCharging)
            ])
            diagnosticCard("Storage", "internaldrive", [
                ("Total", report.storageTotal),
                ("Available", report.storageAvailable)
            ])
            diagnosticCard("USB / Pairing", "cable.connector", [
                ("Connection speed", report.usbConnectionSpeed),
                ("Pairing", report.pairingStatus)
            ])
            diagnosticCard("System", "gearshape.2", [
                ("lockdownd reachable", report.lockdowndReachable)
            ])
        }
    }

    private func diagnosticCard(_ title: String, _ icon: String, _ rows: [(String, DiagnosticValue)]) -> some View {
        InfoCard(title: title, systemImage: icon) {
            ForEach(rows, id: \.0) { row in
                let (text, color) = diagnosticText(row.1)
                KeyValueRow(key: row.0, value: text, valueColor: color)
            }
        }
    }

    private func runDiagnostics() {
        guard let udid = appState.deviceManager.connectedDevice?.id else { return }
        isRunning = true
        Task.detached(priority: .userInitiated) {
            let result = DiagnosticsEngine.run(udid: udid)
            await MainActor.run {
                report = result
                isRunning = false
            }
        }
    }
}
