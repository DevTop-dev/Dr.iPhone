import SwiftUI

struct ScreenTimeView: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                Text("Screen Time").font(.largeTitle.bold())

                InfoCard(title: "What this tool does — and doesn't — do", systemImage: "hourglass") {
                    Text(ScreenTimeGuide.whatThisToolWillNeverDo)
                        .foregroundStyle(.secondary)
                }

                InfoCard(title: "Forgot your Screen Time passcode?", systemImage: "list.bullet.clipboard") {
                    ForEach(ScreenTimeGuide.forgottenScreenTimePasscode) { step in
                        VStack(alignment: .leading, spacing: 4) {
                            Text(step.title).font(.subheadline.weight(.semibold))
                            Text(step.detail).font(.callout).foregroundStyle(.secondary)
                        }
                        .padding(.vertical, 4)
                        Divider()
                    }
                }

                InfoCard(title: "Manage your own Screen Time", systemImage: "gearshape") {
                    Text("On your iPhone: Settings → Screen Time. Downtime, App Limits, " +
                         "Communication Limits and Content & Privacy Restrictions all live there " +
                         "and sync via iCloud if Family Sharing is set up — nothing here needs a " +
                         "desktop tool, by design, since Screen Time state lives entirely on-device.")
                        .foregroundStyle(.secondary)
                }
            }
            .padding(24)
        }
    }
}
