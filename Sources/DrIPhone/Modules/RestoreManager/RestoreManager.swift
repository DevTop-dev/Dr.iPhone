import Foundation
import Combine

/// Module 4 — Restore Manager.
///
/// Wraps `idevicerestore`, which performs a genuine restore by talking to
/// Apple's own signing servers (TSS) for the IPSW you point it at. If
/// Apple isn't signing that firmware anymore, the restore fails — same as
/// it would in Finder. There is no "simulate restore" path: progress is
/// parsed from idevicerestore's real stderr/stdout percentage output, and
/// if the process exits non-zero, Dr.iPhone reports failure, not success.
@MainActor
final class RestoreManager: ObservableObject {
    enum State: Equatable {
        case idle
        case running(stage: String, percent: Double)
        case succeeded
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published private(set) var logLines: [String] = []

    private var process: Process?

    /// Kicks off a real restore of `ipswPath` onto the device identified by
    /// `udid`. `eraseAllData` maps straight to idevicerestore's `-e` flag
    /// (full erase) vs. update-in-place.
    func startRestore(ipswPath: String, udid: String?, eraseAllData: Bool) {
        guard FileManager.default.fileExists(atPath: ipswPath) else {
            state = .failed("IPSW file not found at \(ipswPath).")
            return
        }
        guard let binaryPath = ProcessRunner.resolveBinary("idevicerestore") else {
            state = .failed("idevicerestore is not installed. Run: \(DependencyChecker.installCommand)")
            return
        }

        var args: [String] = []
        if let udid { args += ["-u", udid] }
        if eraseAllData { args.append("-e") }
        args.append(ipswPath)

        logLines.removeAll()
        state = .running(stage: "Starting idevicerestore…", percent: 0)

        let proc = Process()
        proc.executableURL = URL(fileURLWithPath: binaryPath)
        proc.arguments = args
        let pipe = Pipe()
        proc.standardOutput = pipe
        proc.standardError = pipe
        self.process = proc

        let handle = pipe.fileHandleForReading
        handle.readabilityHandler = { [weak self] fh in
            let data = fh.availableData
            guard !data.isEmpty, let text = String(data: data, encoding: .utf8) else { return }
            Task { @MainActor [weak self] in
                self?.ingest(text)
            }
        }

        AppLogger.shared.log("Starting real idevicerestore: \(args.joined(separator: " "))")
        do {
            try proc.run()
        } catch {
            state = .failed("Could not launch idevicerestore: \(error.localizedDescription)")
            return
        }

        proc.terminationHandler = { [weak self] finished in
            Task { @MainActor [weak self] in
                guard let self else { return }
                handle.readabilityHandler = nil
                if finished.terminationStatus == 0 {
                    self.state = .succeeded
                    AppLogger.shared.log("idevicerestore finished successfully.")
                } else {
                    let tail = self.logLines.suffix(5).joined(separator: " / ")
                    self.state = .failed("idevicerestore exited with status \(finished.terminationStatus). \(tail)")
                    AppLogger.shared.log("idevicerestore failed: exit \(finished.terminationStatus)", level: .error)
                }
            }
        }
    }

    func cancel() {
        process?.terminate()
        state = .idle
    }

    /// idevicerestore prints lines like "Sending FastRestoreData (45%)" —
    /// we parse the real percentage out of its real output rather than
    /// driving an independent fake progress bar.
    private func ingest(_ text: String) {
        for rawLine in text.split(separator: "\n") {
            let line = String(rawLine)
            logLines.append(line)
            if logLines.count > 300 { logLines.removeFirst(logLines.count - 300) }

            if let percent = Self.extractPercent(from: line) {
                state = .running(stage: line, percent: percent)
            } else if case .running(_, let lastPercent) = state {
                state = .running(stage: line, percent: lastPercent)
            }
        }
    }

    private static func extractPercent(from line: String) -> Double? {
        guard let openParen = line.lastIndex(of: "("),
              let percentSign = line.lastIndex(of: "%"),
              openParen < percentSign else { return nil }
        let numberSubstring = line[line.index(after: openParen)..<percentSign]
        return Double(numberSubstring)
    }
}
