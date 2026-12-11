import SwiftUI
import AppKit

struct SettingsView: View {
    @EnvironmentObject var appState: AppState
    @AppStorage("appearanceMode") private var appearanceMode: String = "system"

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                Text("Settings").font(.largeTitle.bold())

                InfoCard(title: "Appearance", systemImage: "circle.lefthalf.filled") {
                    Picker("Appearance", selection: $appearanceMode) {
                        Text("System").tag("system")
                        Text("Light").tag("light")
                        Text("Dark").tag("dark")
                    }
                    .pickerStyle(.segmented)
                    .onChange(of: appearanceMode) { _, newValue in
                        applyAppearance(newValue)
                    }
                }
                .onAppear { applyAppearance(appearanceMode) }

                InfoCard(title: "Required Command-Line Tools", systemImage: "wrench.and.screwdriver") {
                    ForEach(appState.dependencyStatuses) { status in
                        HStack {
                            Image(systemName: status.installed ? "checkmark.circle.fill" : "xmark.circle.fill")
                                .foregroundStyle(status.installed ? .green : .red)
                            VStack(alignment: .leading) {
                                Text(status.tool).font(.callout.weight(.medium))
                                Text(status.purpose).font(.caption).foregroundStyle(.secondary)
                            }
                            Spacer()
                        }
                    }
                    Button("Re-check") { appState.refreshDependencies() }
                        .buttonStyle(.bordered)
                    Text(DependencyChecker.installCommand)
                        .font(.system(.callout, design: .monospaced))
                        .textSelection(.enabled)
                        .padding(8)
                        .background(.black.opacity(0.06), in: RoundedRectangle(cornerRadius: 6))
                }

                InfoCard(title: "About", systemImage: "info.circle") {
                    Text("Dr.iPhone drives the real, open-source libimobiledevice / libirecovery / " +
                         "idevicerestore tools. It does not implement or ship any security bypass, " +
                         "jailbreak, or Activation Lock removal functionality.")
                        .foregroundStyle(.secondary)
                }
            }
            .padding(24)
        }
    }

    private func applyAppearance(_ mode: String) {
        switch mode {
        case "light": NSApp.appearance = NSAppearance(named: .aqua)
        case "dark": NSApp.appearance = NSAppearance(named: .darkAqua)
        default: NSApp.appearance = nil
        }
    }
}
