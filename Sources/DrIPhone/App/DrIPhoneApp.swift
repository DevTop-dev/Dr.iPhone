import SwiftUI

@main
struct DrIPhoneApp: App {
    @StateObject private var appState = AppState()

    var body: some Scene {
        WindowGroup("Dr.iPhone") {
            RootView()
                .environmentObject(appState)
                .frame(minWidth: 980, minHeight: 640)
        }
        .windowStyle(.automatic)
        .windowToolbarStyle(.unified)
        .commands {
            CommandGroup(replacing: .newItem) { } // single-window utility app
        }
    }
}

struct RootView: View {
    @EnvironmentObject var appState: AppState

    var body: some View {
        NavigationSplitView {
            SidebarView()
        } detail: {
            DetailContainerView()
        }
        .navigationSplitViewStyle(.balanced)
    }
}
