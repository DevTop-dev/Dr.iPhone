import Foundation
import Combine
import OSLog

/// Module 10 — Logging and Error Management.
///
/// Every module logs through here instead of printing ad hoc, and every
/// log line is something that actually happened (a real command that ran,
/// a real exit code, a real error) — never a cosmetic "success" message
/// decoupled from an actual result.
final class AppLogger: ObservableObject {
    static let shared = AppLogger()

    private let osLog = Logger(subsystem: "com.driphone.app", category: "general")
    private let fileURL: URL
    private let queue = DispatchQueue(label: "com.driphone.logger", qos: .utility)

    @Published private(set) var recentEntries: [LogEntry] = []

    struct LogEntry: Identifiable {
        let id = UUID()
        let timestamp: Date
        let level: Level
        let message: String
    }

    enum Level: String {
        case info = "INFO"
        case warning = "WARN"
        case error = "ERROR"
        case command = "CMD"
    }

    private init() {
        let supportDir = FileManager.default.urls(
            for: .applicationSupportDirectory, in: .userDomainMask
        ).first!.appendingPathComponent("DrIPhone", isDirectory: true)
        try? FileManager.default.createDirectory(at: supportDir, withIntermediateDirectories: true)
        fileURL = supportDir.appendingPathComponent("driphone.log")
    }

    func log(_ message: String, level: Level = .info) {
        let entry = LogEntry(timestamp: Date(), level: level, message: message)
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            self.recentEntries.append(entry)
            if self.recentEntries.count > 500 {
                self.recentEntries.removeFirst(self.recentEntries.count - 500)
            }
        }
        queue.async { [weak self] in
            self?.appendToFile(entry)
        }
        switch level {
        case .info, .command: osLog.info("\(message, privacy: .public)")
        case .warning: osLog.warning("\(message, privacy: .public)")
        case .error: osLog.error("\(message, privacy: .public)")
        }
    }

    /// Records the exact external command that was run — this is what lets
    /// a user (or a bug report) verify that a reported result came from a
    /// real tool invocation, not a hardcoded string.
    func logCommand(_ tool: String, arguments: [String], result: Result<ProcessRunner.Output, Error>) {
        let cmdLine = (["$ \(tool)"] + arguments).joined(separator: " ")
        switch result {
        case .success(let output):
            log("\(cmdLine)  → exit \(output.exitCode)", level: .command)
        case .failure(let error):
            log("\(cmdLine)  → \(error.localizedDescription)", level: .error)
        }
    }

    private func appendToFile(_ entry: LogEntry) {
        let formatter = ISO8601DateFormatter()
        let line = "[\(formatter.string(from: entry.timestamp))] [\(entry.level.rawValue)] \(entry.message)\n"
        guard let data = line.data(using: .utf8) else { return }
        if FileManager.default.fileExists(atPath: fileURL.path) {
            if let handle = try? FileHandle(forWritingTo: fileURL) {
                handle.seekToEndOfFile()
                handle.write(data)
                try? handle.close()
            }
        } else {
            try? data.write(to: fileURL)
        }
    }
}
