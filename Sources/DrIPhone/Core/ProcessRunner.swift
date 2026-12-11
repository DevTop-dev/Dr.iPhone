import Foundation

/// Thin, honest wrapper around `Process` for shelling out to the real
/// `libimobiledevice` / `libirecovery` command-line tools. Every module in
/// Dr.iPhone that talks to a device goes through this — there is no mock
/// mode and no fabricated output. If a binary is missing or the device
/// doesn't answer, callers get a real `.failure`, not a faked success.
enum ProcessRunner {

    struct Output {
        let exitCode: Int32
        let stdout: String
        let stderr: String
        var succeeded: Bool { exitCode == 0 }
    }

    enum RunError: LocalizedError {
        case binaryNotFound(String)
        case launchFailed(String, Error)
        case timedOut(String)

        var errorDescription: String? {
            switch self {
            case .binaryNotFound(let name):
                return "\(name) was not found on this Mac. Install it with " +
                       "`brew install libimobiledevice libirecovery usbmuxd` " +
                       "and try again."
            case .launchFailed(let name, let underlying):
                return "Failed to launch \(name): \(underlying.localizedDescription)"
            case .timedOut(let name):
                return "\(name) did not respond in time."
            }
        }
    }

    /// Resolves a tool name to an absolute path by checking common
    /// Homebrew install locations and $PATH. Returns nil if not found —
    /// callers must handle that rather than pretending the tool ran.
    static func resolveBinary(_ name: String) -> String? {
        let candidates = [
            "/opt/homebrew/bin/\(name)",   // Apple Silicon Homebrew
            "/usr/local/bin/\(name)",      // Intel Homebrew
            "/usr/bin/\(name)"
        ]
        for path in candidates where FileManager.default.isExecutableFile(atPath: path) {
            return path
        }
        // Fall back to PATH via `/usr/bin/which`.
        let which = Process()
        which.executableURL = URL(fileURLWithPath: "/usr/bin/which")
        which.arguments = [name]
        let pipe = Pipe()
        which.standardOutput = pipe
        which.standardError = Pipe()
        do {
            try which.run()
            which.waitUntilExit()
            let data = pipe.fileHandleForReading.readDataToEndOfFile()
            let path = String(data: data, encoding: .utf8)?
                .trimmingCharacters(in: .whitespacesAndNewlines)
            if let path, !path.isEmpty, FileManager.default.isExecutableFile(atPath: path) {
                return path
            }
        } catch {
            return nil
        }
        return nil
    }

    /// Runs a resolved binary with arguments and a wall-clock timeout.
    /// Real process, real exit code, real stdout/stderr — nothing here is
    /// simulated.
    @discardableResult
    static func run(
        tool: String,
        arguments: [String],
        timeout: TimeInterval = 20
    ) throws -> Output {
        guard let binaryPath = resolveBinary(tool) else {
            throw RunError.binaryNotFound(tool)
        }

        let process = Process()
        process.executableURL = URL(fileURLWithPath: binaryPath)
        process.arguments = arguments

        let stdoutPipe = Pipe()
        let stderrPipe = Pipe()
        process.standardOutput = stdoutPipe
        process.standardError = stderrPipe

        do {
            try process.run()
        } catch {
            throw RunError.launchFailed(tool, error)
        }

        let deadline = Date().addingTimeInterval(timeout)
        while process.isRunning && Date() < deadline {
            usleep(50_000) // 50ms poll — this is a CLI wrapper, not a UI loop.
        }
        if process.isRunning {
            process.terminate()
            throw RunError.timedOut(tool)
        }

        let outData = stdoutPipe.fileHandleForReading.readDataToEndOfFile()
        let errData = stderrPipe.fileHandleForReading.readDataToEndOfFile()
        return Output(
            exitCode: process.terminationStatus,
            stdout: String(data: outData, encoding: .utf8) ?? "",
            stderr: String(data: errData, encoding: .utf8) ?? ""
        )
    }
}
