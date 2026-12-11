import SwiftUI

struct RecoveryView: View {
    @EnvironmentObject var appState: AppState

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                HStack {
                    Text("Recovery / DFU Mode").font(.largeTitle.bold())
                    Spacer()
                    Button("Check Now") { appState.checkRecoveryMode() }
                        .buttonStyle(.borderedProminent)
                }

                InfoCard(title: "Status", systemImage: "exclamationmark.triangle") {
                    switch appState.recoveryMode {
                    case .none:
                        Text("No device detected in Recovery or DFU mode.").foregroundStyle(.secondary)
                    case .recovery(let info):
                        StatusBadge(text: "Recovery Mode", style: .warning)
                        Text(info).font(.system(.caption, design: .monospaced)).textSelection(.enabled)
                        Button("Exit Recovery Mode (reboot normally)") {
                            try? RecoveryManager.exitRecoveryMode()
                        }
                        .buttonStyle(.bordered)
                    case .dfu(let info):
                        StatusBadge(text: "DFU Mode", style: .bad)
                        Text(info).font(.system(.caption, design: .monospaced)).textSelection(.enabled)
                    }
                    if let error = appState.recoveryCheckError {
                        Text(error).font(.caption).foregroundStyle(.orange)
                    }
                }

                InfoCard(title: "How to enter Recovery Mode", systemImage: "list.number") {
                    Text("Face ID iPhones: quickly press & release Volume Up, quickly press & " +
                         "release Volume Down, then press & hold the Side button until you see " +
                         "the recovery-mode screen (connect to a Mac first).")
                        .foregroundStyle(.secondary)
                }

                InfoCard(title: "How to enter DFU Mode", systemImage: "list.number") {
                    Text("Press & quickly release Volume Up, press & quickly release Volume Down, " +
                         "then press & hold the Side button until the screen goes black — keep " +
                         "holding Side and also hold Volume Down for 5 seconds, then release Side " +
                         "only and keep holding Volume Down until Dr.iPhone/Finder recognizes the device.")
                        .foregroundStyle(.secondary)
                }
            }
            .padding(24)
        }
    }
}
