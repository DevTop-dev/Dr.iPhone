import SwiftUI

struct LogsView: View {
    @ObservedObject private var logger = AppLogger.shared

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Logs").font(.largeTitle.bold())
                Spacer()
                Text("\(logger.recentEntries.count) entries").foregroundStyle(.secondary)
            }
            .padding([.horizontal, .top], 24)

            List(logger.recentEntries.reversed()) { entry in
                HStack(alignment: .top, spacing: 10) {
                    Text(entry.level.rawValue)
                        .font(.system(.caption, design: .monospaced).weight(.bold))
                        .foregroundStyle(color(for: entry.level))
                        .frame(width: 44, alignment: .leading)
                    Text(entry.timestamp.formatted(date: .omitted, time: .standard))
                        .font(.system(.caption, design: .monospaced))
                        .foregroundStyle(.secondary)
                    Text(entry.message)
                        .font(.system(.caption, design: .monospaced))
                        .textSelection(.enabled)
                }
            }
            .listStyle(.inset)
        }
    }

    private func color(for level: AppLogger.Level) -> Color {
        switch level {
        case .info: return .primary
        case .warning: return .orange
        case .error: return .red
        case .command: return .blue
        }
    }
}
