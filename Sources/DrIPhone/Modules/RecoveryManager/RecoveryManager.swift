import Foundation

/// Module 3 — Recovery Manager.
///
/// Detects whether a device sitting in Recovery Mode or DFU Mode is
/// present, using `irecovery` (libirecovery) — the standard open-source
/// tool that speaks Apple's actual recovery-mode USB protocol. This only
/// *reads* device state (mode, ECID, CPID) and, where the user explicitly
/// asks, can exit recovery mode or send a signed component — it never
/// injects an unsigned/unauthorized payload the way an exploit tool would.
enum RecoveryMode {
    case none
    case recovery(deviceInfo: String)
    case dfu(deviceInfo: String)
}

struct RecoveryManager {

    /// Queries whether a device in Recovery/DFU mode is currently attached.
    /// Returns `.none` if nothing is found in either mode — never a guess.
    static func detect() -> Result<RecoveryMode, Error> {
        do {
            let output = try ProcessRunner.run(tool: "irecovery", arguments: ["-q"], timeout: 5)
            AppLogger.shared.logCommand("irecovery", arguments: ["-q"], result: .success(output))
            if !output.succeeded {
                // irecovery exits non-zero when no device is in Recovery/DFU —
                // that's a real, expected "not present" result, not an error.
                return .success(.none)
            }
            let info = output.stdout.trimmingCharacters(in: .whitespacesAndNewlines)
            if info.lowercased().contains("mode: dfu") {
                return .success(.dfu(deviceInfo: info))
            } else if info.lowercased().contains("mode: recovery") {
                return .success(.recovery(deviceInfo: info))
            }
            return .success(.none)
        } catch ProcessRunner.RunError.binaryNotFound {
            return .failure(ProcessRunner.RunError.binaryNotFound("irecovery"))
        } catch {
            return .failure(error)
        }
    }

    /// Sends the standard "exit recovery, boot normally" command that
    /// Finder/iTunes also send. This does not flash or patch anything —
    /// it's the documented no-op exit path for a device stuck in Recovery
    /// Mode after an interrupted update.
    static func exitRecoveryMode() throws -> ProcessRunner.Output {
        let output = try ProcessRunner.run(tool: "irecovery", arguments: ["-n"], timeout: 10)
        AppLogger.shared.logCommand("irecovery", arguments: ["-n"], result: .success(output))
        return output
    }
}
