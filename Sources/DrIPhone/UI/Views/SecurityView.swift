import SwiftUI

struct SecurityView: View {
    @EnvironmentObject var appState: AppState

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                Text("Security").font(.largeTitle.bold())

                if let device = appState.deviceManager.connectedDevice {
                    let snapshot = DeviceSecurityInfo.snapshot(for: device)

                    InfoCard(title: "Mac ↔ iPhone Trust", systemImage: "checkmark.shield") {
                        StatusBadge(
                            text: snapshot.pairingState.rawValue,
                            style: snapshot.pairingState == .paired ? .good : .warning
                        )
                    }

                    InfoCard(title: "Lock Screen State", systemImage: "lock") {
                        let (text, color) = diagnosticText(snapshot.lockScreenState)
                        Text(text).foregroundStyle(color)
                    }

                    InfoCard(title: "Activation Lock", systemImage: "lock.icloud") {
                        Text(snapshot.activationLockNote).foregroundStyle(.secondary)
                        Link("Check Activation Lock status at Apple →",
                             destination: URL(string: "https://checkcoverage.apple.com")!)
                    }

                    InfoCard(title: "If you're locked out", systemImage: "questionmark.circle") {
                        ForEach(snapshot.recoveryGuidance) { step in
                            VStack(alignment: .leading, spacing: 4) {
                                Text(step.title).font(.subheadline.weight(.semibold))
                                Text(step.detail).font(.callout).foregroundStyle(.secondary)
                            }
                            .padding(.vertical, 4)
                            Divider()
                        }
                    }
                } else {
                    InfoCard(title: "No device connected", systemImage: "iphone.slash") {
                        Text("Connect an iPhone to see its pairing/trust status.")
                            .foregroundStyle(.secondary)
                    }
                }

                InfoCard(title: "What Dr.iPhone will never do", systemImage: "hand.raised") {
                    Text("No Activation Lock removal, no credential extraction, no Screen Time " +
                         "or lock-screen passcode bypass, no unsigned firmware, no use of " +
                         "devices without the owner's authorization. These aren't missing " +
                         "features — they're outside the scope of what this app will ever do.")
                        .foregroundStyle(.secondary)
                }
            }
            .padding(24)
        }
    }
}
