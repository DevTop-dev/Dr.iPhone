import SwiftUI

struct CompatibilityView: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                Text("ZiPhone Repository Analysis").font(.largeTitle.bold())

                InfoCard(title: "Source reviewed", systemImage: "link") {
                    Link(ZiPhoneCompatibilityModule.repositoryURL,
                         destination: URL(string: ZiPhoneCompatibilityModule.repositoryURL)!)
                    Text("License: \(ZiPhoneCompatibilityModule.license)").foregroundStyle(.secondary)
                }

                ForEach(ZiPhoneCompatibilityModule.findings) { finding in
                    InfoCard(title: finding.component, systemImage: "doc.text.magnifyingglass") {
                        StatusBadge(text: finding.verdict, style: .warning)
                        Text(finding.reason).foregroundStyle(.secondary)
                    }
                }

                InfoCard(title: "Full writeup", systemImage: "doc.richtext") {
                    Text("See ZIPHONE_ANALYSIS.md in the repository root for the complete analysis.")
                        .foregroundStyle(.secondary)
                }
            }
            .padding(24)
        }
    }
}
