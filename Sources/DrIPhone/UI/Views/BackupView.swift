import SwiftUI
import AppKit

struct BackupView: View {
    @EnvironmentObject var appState: AppState
    @State private var destination: String = (NSSearchPathForDirectoriesInDomains(.documentDirectory, .userDomainMask, true).first ?? "") + "/DrIPhoneBackups"
    @State private var source: String = ""

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                Text("Backup & Restore").font(.largeTitle.bold())

                InfoCard(title: "Back up this device", systemImage: "externaldrive.badge.plus") {
                    HStack {
                        TextField("Destination folder", text: $destination)
                            .textFieldStyle(.roundedBorder)
                        Button("Choose…") { chooseFolder { destination = $0 } }
                    }
                    HStack {
                        Button("Start Backup") {
                            appState.backupManager.startBackup(
                                udid: appState.deviceManager.connectedDevice?.id,
                                destinationDirectory: destination,
                                encrypted: false
                            )
                        }
                        .buttonStyle(.borderedProminent)
                        .disabled(appState.deviceManager.connectedDevice == nil || isBusy)

                        if isBusy {
                            Button("Cancel", role: .destructive) { appState.backupManager.cancel() }
                        }
                    }
                    statusView
                }

                InfoCard(title: "Restore from a backup", systemImage: "arrow.uturn.backward.circle") {
                    HStack {
                        TextField("Backup folder", text: $source)
                            .textFieldStyle(.roundedBorder)
                        Button("Choose…") { chooseFolder { source = $0 } }
                    }
                    Button("Start Restore") {
                        appState.backupManager.startRestore(
                            udid: appState.deviceManager.connectedDevice?.id,
                            sourceDirectory: source
                        )
                    }
                    .buttonStyle(.bordered)
                    .disabled(source.isEmpty || isBusy)
                    Text("Uses idevicebackup2 restore — the same local-backup restore path Finder uses. The device will reboot during restore.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }

                if !appState.backupManager.logLines.isEmpty {
                    InfoCard(title: "Live Output", systemImage: "terminal") {
                        ScrollView {
                            Text(appState.backupManager.logLines.joined(separator: "\n"))
                                .font(.system(.caption, design: .monospaced))
                                .textSelection(.enabled)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }
                        .frame(maxHeight: 180)
                    }
                }
            }
            .padding(24)
        }
    }

    private var isBusy: Bool {
        if case .running = appState.backupManager.state { return true }
        return false
    }

    @ViewBuilder
    private var statusView: some View {
        switch appState.backupManager.state {
        case .idle:
            EmptyView()
        case .running(let line):
            HStack { ProgressView().controlSize(.small); Text(line).font(.caption).lineLimit(1) }
        case .succeeded(let path):
            StatusBadge(text: "Completed → \(path)", style: .good)
        case .failed(let reason):
            StatusBadge(text: reason, style: .bad)
        }
    }

    private func chooseFolder(_ completion: @escaping (String) -> Void) {
        let panel = NSOpenPanel()
        panel.canChooseDirectories = true
        panel.canChooseFiles = false
        panel.allowsMultipleSelection = false
        if panel.runModal() == .OK, let url = panel.url {
            completion(url.path)
        }
    }
}
