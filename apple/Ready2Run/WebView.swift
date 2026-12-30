import SwiftUI
import WebKit
import AVFoundation

/// Offline-capable WKWebView shell:
/// - Serves the bundled `public/` frontend through the `r2r://` scheme.
/// - Proxies `/api/*` requests to the production server.
/// - Bridges `window.R2R_NATIVE_SPEAK` to AVSpeechSynthesizer for offline pronunciation.
struct WebView: UIViewRepresentable {
    private let remoteBase = URL(string: "https://ready2run.cn")!
    private let startURL = URL(string: "r2r://local/index.html")!

    func makeCoordinator() -> Coordinator { Coordinator(remoteBase: remoteBase) }

    func makeUIView(context: Context) -> WKWebView {
        let coordinator = context.coordinator
        let configuration = WKWebViewConfiguration()
        configuration.setURLSchemeHandler(coordinator, forURLScheme: "r2r")
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.websiteDataStore = .default()

        let content = configuration.userContentController
        content.add(coordinator, name: "r2rSpeak")
        content.addUserScript(
            WKUserScript(source: Self.bridgeScript, injectionTime: .atDocumentStart, forMainFrameOnly: true)
        )
        content.addUserScript(
            WKUserScript(source: Self.hideDonationScript, injectionTime: .atDocumentEnd, forMainFrameOnly: true)
        )

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = coordinator
        webView.allowsBackForwardNavigationGestures = true
        webView.scrollView.keyboardDismissMode = .interactive
        webView.load(URLRequest(url: startURL))
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    private static let bridgeScript = """
    (function () {
      window.R2R_NATIVE_SPEAK = function (text, accent) {
        try {
          window.webkit.messageHandlers.r2rSpeak.postMessage({
            text: String(text || ''),
            accent: String(accent || 'us')
          });
          return true;
        } catch (e) {
          return false;
        }
      };
      var origFetch = window.fetch;
      window.fetch = function (input, init) {
        init = init || {};
        var method = String(init.method || 'GET').toUpperCase();
        if (method !== 'GET' && method !== 'HEAD' && typeof init.body === 'string' && init.body.length) {
          var headers = new Headers(init.headers || {});
          try {
            headers.set('X-R2R-Body-B64', btoa(unescape(encodeURIComponent(init.body))));
          } catch (e) {}
          var next = {};
          for (var k in init) next[k] = init[k];
          next.headers = headers;
          delete next.body;
          init = next;
        }
        return origFetch.call(this, input, init);
      };
    })();
    """

    private static let hideDonationScript = """
    (function () {
      var css = '.donate-btn,.rail-donate,#btnDonateSettings,.settings-panel:has(#btnDonateSettings),[data-support],[data-brand-action="donate"],[data-about-donate]{display:none !important;}';
      var s = document.createElement('style');
      s.textContent = css;
      if (document.head) document.head.appendChild(s);
    })();
    """

    final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler, WKURLSchemeHandler {
        private let remoteBase: URL
        private let synthesizer = AVSpeechSynthesizer()
        private var stoppedTasks = Set<ObjectIdentifier>()

        init(remoteBase: URL) {
            self.remoteBase = remoteBase
        }

        // MARK: Navigation

        func webView(
            _ webView: WKWebView,
            decidePolicyFor navigationAction: WKNavigationAction,
            decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
        ) {
            guard let url = navigationAction.request.url else {
                decisionHandler(.allow)
                return
            }
            if url.scheme == "r2r" || url.host == remoteBase.host || (url.host?.hasSuffix(".ready2run.cn") ?? false) {
                decisionHandler(.allow)
            } else {
                UIApplication.shared.open(url)
                decisionHandler(.cancel)
            }
        }

        // MARK: Native speech bridge

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let body = message.body as? [String: Any],
                  let text = body["text"] as? String,
                  !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }
            let accent = body["accent"] as? String ?? "us"
            let language = accent == "uk" ? "en-GB" : "en-US"
            let utterance = AVSpeechUtterance(string: text)
            utterance.voice = AVSpeechSynthesisVoice(language: language)
            utterance.rate = AVSpeechUtteranceDefaultSpeechRate * 0.94
            synthesizer.stopSpeaking(at: .immediate)
            synthesizer.speak(utterance)
        }

        // MARK: r2r:// scheme

        func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
            guard let url = urlSchemeTask.request.url else {
                urlSchemeTask.didFailWithError(URLError(.badURL))
                return
            }
            let path = url.path.isEmpty ? "/" : url.path
            if path.hasPrefix("/api/") {
                proxyAPI(urlSchemeTask, url: url)
            } else {
                serveStatic(urlSchemeTask, path: path)
            }
        }

        func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
            stoppedTasks.insert(ObjectIdentifier(urlSchemeTask))
        }

        private func serveStatic(_ task: WKURLSchemeTask, path: String) {
            guard let root = Bundle.main.url(forResource: "public", withExtension: nil) else {
                respond(task, status: 500, headers: ["Content-Type": "text/plain"], data: Data("Missing bundle resources".utf8))
                return
            }
            var rel = path.hasPrefix("/") ? String(path.dropFirst()) : path
            if rel.isEmpty { rel = "index.html" }
            var fileURL = root.appendingPathComponent(rel)
            if rel.contains("..") {
                respond(task, status: 403, headers: ["Content-Type": "text/plain"], data: Data())
                return
            }
            if !FileManager.default.fileExists(atPath: fileURL.path) {
                if (rel as NSString).pathExtension.isEmpty {
                    fileURL = root.appendingPathComponent("index.html")
                } else {
                    respond(task, status: 404, headers: ["Content-Type": "text/plain"], data: Data())
                    return
                }
            }
            var isDir: ObjCBool = false
            if FileManager.default.fileExists(atPath: fileURL.path, isDirectory: &isDir), isDir.boolValue {
                fileURL = fileURL.appendingPathComponent("index.html")
            }
            guard let data = try? Data(contentsOf: fileURL) else {
                respond(task, status: 404, headers: ["Content-Type": "text/plain"], data: Data())
                return
            }
            let mime = mimeType(for: fileURL.pathExtension.lowercased())
            respond(task, status: 200, headers: ["Content-Type": mime, "Cache-Control": "no-cache"], data: data)
        }

        private func proxyAPI(_ task: WKURLSchemeTask, url: URL) {
            let request = task.request
            guard var components = URLComponents(url: remoteBase, resolvingAgainstBaseURL: false) else {
                task.didFailWithError(URLError(.badURL))
                return
            }
            components.path = url.path
            components.query = url.query
            guard let remoteURL = components.url else {
                task.didFailWithError(URLError(.badURL))
                return
            }
            var remoteRequest = URLRequest(url: remoteURL)
            remoteRequest.httpMethod = request.httpMethod
            remoteRequest.timeoutInterval = 30
            var headers = request.allHTTPHeaderFields ?? [:]
            let bodyB64 = headers["X-R2R-Body-B64"] ?? headers["x-r2r-body-b64"]
            headers.removeValue(forKey: "X-R2R-Body-B64")
            headers.removeValue(forKey: "x-r2r-body-b64")
            headers.removeValue(forKey: "Content-Length")
            headers.removeValue(forKey: "Host")
            headers.removeValue(forKey: "Origin")
            headers.removeValue(forKey: "Referer")
            if let b64 = bodyB64, let data = Data(base64Encoded: b64, options: .ignoreUnknownCharacters) {
                remoteRequest.httpBody = data
                if headers["Content-Type"] == nil { headers["Content-Type"] = "application/json" }
            } else if let body = request.httpBody {
                remoteRequest.httpBody = body
            }
            for (k, v) in headers {
                remoteRequest.setValue(v, forHTTPHeaderField: k)
            }
            let id = ObjectIdentifier(task)
            URLSession.shared.dataTask(with: remoteRequest) { [weak self] data, response, error in
                DispatchQueue.main.async {
                    guard let self, !self.stoppedTasks.contains(id) else { return }
                    self.stoppedTasks.remove(id)
                    if let error {
                        task.didFailWithError(error)
                        return
                    }
                    guard let http = response as? HTTPURLResponse else {
                        task.didFailWithError(URLError(.badServerResponse))
                        return
                    }
                    var outHeaders: [String: String] = [:]
                    for (key, value) in http.allHeaderFields {
                        let k = String(describing: key)
                        if ["content-encoding", "content-length", "transfer-encoding", "connection"].contains(k.lowercased()) { continue }
                        outHeaders[k] = String(describing: value)
                    }
                    let payload = data ?? Data()
                    let out = HTTPURLResponse(url: url, statusCode: http.statusCode, httpVersion: "HTTP/1.1", headerFields: outHeaders)!
                    task.didReceive(out)
                    task.didReceive(payload)
                    task.didFinish()
                }
            }.resume()
        }

        private func respond(_ task: WKURLSchemeTask, status: Int, headers: [String: String], data: Data) {
            DispatchQueue.main.async { [weak self] in
                let id = ObjectIdentifier(task)
                guard let self, !self.stoppedTasks.contains(id) else { return }
                self.stoppedTasks.remove(id)
                guard let url = task.request.url else { return }
                var h = headers
                h["Content-Length"] = String(data.count)
                let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: h)!
                task.didReceive(response)
                task.didReceive(data)
                task.didFinish()
            }
        }

        private func mimeType(for ext: String) -> String {
            switch ext {
            case "html": return "text/html; charset=utf-8"
            case "css": return "text/css; charset=utf-8"
            case "js", "mjs": return "text/javascript; charset=utf-8"
            case "json": return "application/json; charset=utf-8"
            case "webmanifest": return "application/manifest+json; charset=utf-8"
            case "svg": return "image/svg+xml"
            case "png": return "image/png"
            case "jpg", "jpeg": return "image/jpeg"
            case "ico": return "image/x-icon"
            case "wav": return "audio/wav"
            case "mp3": return "audio/mpeg"
            case "woff2": return "font/woff2"
            default: return "application/octet-stream"
            }
        }
    }
}
