import Foundation

/// Module 5 — Backup Manager.
///
/// Wraps `idevicebackup2 backup` / `idevicebackup2 restore`, the standard
/// libimobiledevice tool that performs a real local backup/restore using
/// the same lockdownd backup service as Finder/iTunes. Progress is parsed
/// from its actual stdout.
@MainActor
final class BackupManager: ObservableObject {
    enum State: Equatable {
        case idle
        case running(String)
        case succeeded(path: String)
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published private(set) var logLines: [String] = []

    private var process: Process?

    func startBackup(udid: String?, destinationDirectory: String, encrypted: Bool) {
        guard let binaryPath = ProcessRunner.resolveBinary("idevicebackup2") else {
            state = .failed("idevicebackup2 is not installed. Run: \(DependencyChecker.installCommand)")
            return
        }
        do {
            try FileManager.default.createDirectory(
                atPath: destinationDirectory, withIntermediateDirectories: true
            )
        } catch {
            state = .failed("Could not create backup folder: \(error.localizedDescription)")
            return
        }

        var args: [String] = []
        if let udid { args += ["-u", udid] }
        args += ["backup", destinationDirectory]

        run(binaryPath: binaryPath, args: args, isBackup: true, destination: destinationDirectory)
    }

    func startRestore(udid: String?, sourceDirectory: String) {
        guard let binaryPath = ProcessRunner.resolveBinary("idevicebackup2") else {
            state = .failed("idevicebackup2 is not installed. Run: \(DependencyChecker.installCommand)")
            return
        }
        guard FileManager.default.fileExists(atPath: sourceDirectory) else {
            state = .failed("Backup folder not found at \(sourceDirectory).")
            return
        }
        var args: [String] = []
        if let udid { args += ["-u", udid] }
        args += ["restore", sourceDirectory]

        run(binaryPath: binaryPath, args: args, isBackup: false, destination: sourceDirectory)
    }

    func cancel() {
        process?.terminate()
        state = .idle
    }

    private func run(binaryPath: String, args: [String], isBackup: Bool, destination: String) {
        logLines.removeAll()
        state = .running(isBackup ? "Starting backup…" : "Starting restore…")

        let proc = Process()
        proc.executableURL = URL(fileURLWithPath: binaryPath)
        proc.arguments = args
        let pipe = Pipe()
        proc.standardOutput = pipe
        proc.standardError = pipe
        process = proc

        let handle = pipe.fileHandleForReading
        handle.readabilityHandler = { [weak self] fh in
            let data = fh.availableData
            guard !data.isEmpty, let text = String(data: data, encoding: .utf8) else { return }
            Task { @MainActor [weak self] in
                self?.ingest(text)
            }
        }

        AppLogger.shared.log("Starting idevicebackup2 \(args.joined(separator: " "))")
        do {
            try proc.run()
        } catch {
            state = .failed("Could not launch idevicebackup2: \(error.localizedDescription)")
            return
        }

        proc.terminationHandler = { [weak self] finished in
            Task { @MainActor [weak self] in
                guard let self else { return }
                handle.readabilityHandler = nil
                if finished.terminationStatus == 0 {
                    self.state = .succeeded(path: destination)
                    AppLogger.shared.log("idevicebackup2 finished successfully.")
                } else {
                    let tail = self.logLines.suffix(5).joined(separator: " / ")
                    self.state = .failed("idevicebackup2 exited with status \(finished.terminationStatus). \(tail)")
                    AppLogger.shared.log("idevicebackup2 failed: exit \(finished.terminationStatus)", level: .error)
                }
            }
        }
    }

    private func ingest(_ text: String) {
        for rawLine in text.split(separator: "\n") {
            let line = String(rawLine)
            logLines.append(line)
            if logLines.count > 300 { logLines.removeFirst(logLines.count - 300) }
            state = .running(line)
        }
    }
}
