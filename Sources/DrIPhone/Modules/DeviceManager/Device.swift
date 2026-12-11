import Foundation

/// A connected iPhone, populated only from fields that `ideviceinfo` /
/// `idevicepair` actually returned. Every field is Optional on purpose —
/// if the device or iOS version didn't expose a value, Dr.iPhone shows
/// "Unavailable", never a guess.
struct Device: Identifiable, Equatable {
    let id: String // UDID
    var name: String?
    var productType: String?       // e.g. "iPhone15,2"
    var marketingName: String?     // resolved from productType, see DeviceCatalog
    var iosVersion: String?
    var buildVersion: String?
    var serialNumber: String?
    var storageCapacityBytes: Int64?
    var storageAvailableBytes: Int64?
    var batteryCurrentCapacityPercent: Int?
    var mode: DeviceMode = .unknown
    var pairingState: PairingState = .unknown

    enum DeviceMode: String {
        case normal = "Normal (iOS running)"
        case recovery = "Recovery Mode"
        case dfu = "DFU Mode"
        case unreachable = "Unreachable"
        case unknown = "Unknown"
    }

    enum PairingState: String {
        case paired = "Paired & Trusted"
        case notPaired = "Not Paired"
        case pairingDialogPending = "Awaiting Trust on Device"
        case unknown = "Unknown"
    }
}

/// Minimal, honestly-sourced product-type → marketing-name table for
/// display purposes only. Not used for anything functional — if a model
/// isn't in the table, Dr.iPhone just shows the raw product type instead
/// of inventing a name.
enum DeviceCatalog {
    static let marketingNames: [String: String] = [
        "iPhone14,2": "iPhone 13 Pro",
        "iPhone14,3": "iPhone 13 Pro Max",
        "iPhone14,4": "iPhone 13 mini",
        "iPhone14,5": "iPhone 13",
        "iPhone14,6": "iPhone SE (3rd generation)",
        "iPhone14,7": "iPhone 14",
        "iPhone14,8": "iPhone 14 Plus",
        "iPhone15,2": "iPhone 14 Pro",
        "iPhone15,3": "iPhone 14 Pro Max",
        "iPhone15,4": "iPhone 15",
        "iPhone15,5": "iPhone 15 Plus",
        "iPhone16,1": "iPhone 15 Pro",
        "iPhone16,2": "iPhone 15 Pro Max",
        "iPhone17,1": "iPhone 16 Pro",
        "iPhone17,2": "iPhone 16 Pro Max",
        "iPhone17,3": "iPhone 16",
        "iPhone17,4": "iPhone 16 Plus"
    ]

    static func name(for productType: String?) -> String? {
        guard let productType else { return nil }
        return marketingNames[productType]
    }
}
