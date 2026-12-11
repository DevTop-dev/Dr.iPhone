import SwiftUI
import AppKit
import UniformTypeIdentifiers

struct RestoreView: View {
    @EnvironmentObject var appState: AppState
    @State private var ipswPath = ""
    @State private var eraseAllData = true

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                Text("Firmware Restore").font(.largeTitle.bold())

                InfoCard(title: "About this feature", systemImage: "info.circle") {
                    Text("Restores from a real, signed IPSW using idevicerestore, which talks to " +
                         "Apple's own signing servers — exactly like Finder does. If Apple has " +
                         "stopped signing the firmware you point this at, the restore will fail; " +
                         "that's Apple's server-side protection working, not a bug here.")
                        .foregroundStyle(.secondary)
                }

                InfoCard(title: "Restore device", systemImage: "arrow.triangle.2.circlepath") {
                    HStack {
                        TextField("Path to .ipsw file", text: $ipswPath)
                            .textFieldStyle(.roundedBorder)
                        Button("Choose…") { chooseIPSW() }
                    }
                    Toggle("Erase all data (full restore, not update-in-place)", isOn: $eraseAllData)

                    HStack {
                        Button("Start Restore") {
                            appState.restoreManager.startRestore(
                                ipswPath: ipswPath,
                                udid: appState.deviceManager.connectedDevice?.id,
                                eraseAllData: eraseAllData
                            )
                        }
                        .buttonStyle(.borderedProminent)
                        .disabled(ipswPath.isEmpty || isBusy)

                        if isBusy {
                            Button("Cancel", role: .destructive) { appState.restoreManager.cancel() }
                        }
                    }

                    progressView
                }

                if !appState.restoreManager.logLines.isEmpty {
                    InfoCard(title: "Live idevicerestore Output", systemImage: "terminal") {
                        ScrollView {
                            Text(appState.restoreManager.logLines.joined(separator: "\n"))
                                .font(.system(.caption, design: .monospaced))
                                .textSelection(.enabled)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }
                        .frame(maxHeight: 220)
                    }
                }
            }
            .padding(24)
        }
    }

    private var isBusy: Bool {
        if case .running = appState.restoreManager.state { return true }
        return false
    }

    @ViewBuilder
    private var progressView: some View {
        switch appState.restoreManager.state {
        case .idle:
            EmptyView()
        case .running(let stage, let percent):
            VStack(alignment: .leading, spacing: 6) {
                ProgressView(value: percent, total: 100)
                Text(stage).font(.caption).foregroundStyle(.secondary).lineLimit(1)
            }
        case .succeeded:
            StatusBadge(text: "Restore completed", style: .good)
        case .failed(let reason):
            StatusBadge(text: reason, style: .bad)
        }
    }

    private func chooseIPSW() {
        let panel = NSOpenPanel()
        panel.canChooseFiles = true
        panel.canChooseDirectories = false
        panel.allowedContentTypes = []
        panel.allowsOtherFileTypes = true
        if panel.runModal() == .OK, let url = panel.url {
            ipswPath = url.path
        }
    }
}
