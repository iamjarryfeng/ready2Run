import SwiftUI

struct ContentView: View {
    private let url = URL(string: "https://ready2run.cn")!

    var body: some View {
        WebView(url: url)
            .ignoresSafeArea(edges: .bottom)
    }
}

#Preview {
    ContentView()
}
