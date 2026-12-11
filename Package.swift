// swift-tools-version:5.9
// Dr.iPhone — macOS iPhone diagnostics, backup & recovery-mode tool.
//
// This is a Swift Package rather than a hand-authored .xcodeproj on purpose:
// Xcode opens and runs Swift packages directly (File > Open... on this
// folder), and a hand-typed .pbxproj is far more likely to end up silently
// corrupt than a Package.swift is. See INSTALL.md for exact steps.

import PackageDescription

let package = Package(
    name: "DrIPhone",
    platforms: [
        .macOS(.v13)
    ],
    targets: [
        .executableTarget(
            name: "DrIPhone",
            path: "Sources/DrIPhone",
            resources: []
        )
    ]
)
