import Capacitor
import UIKit
import StoreKit
import WebKit

final class FriendlyVoiceViewController: CAPBridgeViewController {
    fileprivate var commerceEnvironment: CommerceEnvironment = .unavailable

    override func instanceDescriptor() -> InstanceDescriptor {
        let descriptor = super.instanceDescriptor()
        // TestFlight and App Store share the live game origin. Never open or
        // migrate the previous isolated test account's WebView storage.
        descriptor.urlHostname = "localhost"
        return descriptor
    }

    private func installStoreEnvironment() {
        let flag = commerceEnvironment.rawValue
        let code = "Object.defineProperty(window,'__mjStoreKit',{value:'\(flag)',writable:false,configurable:false});"
        let script = WKUserScript(source: code, injectionTime: .atDocumentStart, forMainFrameOnly: true)
        webView?.configuration.userContentController.addUserScript(script)
    }


    override func capacitorDidLoad() {
        installStoreEnvironment()
        bridge?.registerPluginInstance(FriendlyVoicePlugin())
        bridge?.registerPluginInstance(ScreenAwakePlugin())
        bridge?.registerPluginInstance(LobbySharePlugin())
    }
}

/// Open the composer only. The sender picks a conversation and confirms delivery in WhatsApp.
@objc(LobbySharePlugin)
public final class LobbySharePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "LobbySharePlugin"
    public let jsName = "LobbyShare"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "whatsapp", returnType: CAPPluginReturnPromise)
    ]

    @objc func whatsapp(_ call: CAPPluginCall) {
        guard let text = call.getString("text"), text.utf16.count <= 1200,
              text.contains("https://www.mjabid.com/?room=") else {
            call.reject("INVALID_INVITATION")
            return
        }
        var link = URLComponents()
        link.scheme = "whatsapp"
        link.host = "send"
        link.queryItems = [URLQueryItem(name: "text", value: text)]
        // Preserve a literal plus in a player name when decoded by form-style parsers.
        let encoded = link.percentEncodedQuery
        link.percentEncodedQuery = encoded?.replacingOccurrences(of: "+", with: "%2B")
        guard let url = link.url else {
            call.reject("INVALID_INVITATION")
            return
        }
        DispatchQueue.main.async {
            UIApplication.shared.open(url, options: [:]) { opened in
                if opened {
                    call.resolve()
                } else {
                    // The shared web client copies the invitation when WhatsApp is unavailable.
                    call.reject("WHATSAPP_UNAVAILABLE")
                }
            }
        }
    }
}

// Resolve the StoreKit environment before Capacitor opens an account database.
// An app transaction is a routing hint only. All entitlements and purchases
// are settled server-side against the authenticated, matching store.
private enum CommerceEnvironment: String {
    case production = "PRODUCTION"
    case sandbox = "SANDBOX"
    case unavailable = "UNAVAILABLE"

    static func receiptEnvironment() -> CommerceEnvironment {
        // Older operating systems may have only a receipt URL. Never interpret
        // an absent receipt as permission to start a payment.
        guard let url = Bundle.main.appStoreReceiptURL else { return .unavailable }
        if url.lastPathComponent == "sandboxReceipt" { return .sandbox }
        if url.lastPathComponent == "receipt" && FileManager.default.fileExists(atPath: url.path) {
            return .production
        }
        return .unavailable
    }

    static func current() async -> CommerceEnvironment {
        if #available(iOS 16.0, *) {
            do {
                let result = try await AppTransaction.shared
                guard case .verified(let info) = result,
                      info.bundleID == Bundle.main.bundleIdentifier else { return .unavailable }
                if info.environment == .sandbox { return .sandbox }
                if info.environment == .production { return .production }
                return .unavailable
            } catch {
                return receiptEnvironment()
            }
        }
        return receiptEnvironment()
    }
}

final class MajabeedLaunchViewController: UIViewController {
    private var started = false
    private var finished = false
    private var lookup: Task<Void, Never>?
    override var prefersStatusBarHidden: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.04, green: 0.16, blue: 0.12, alpha: 1)
        let spinner = UIActivityIndicatorView(style: .large)
        spinner.color = UIColor(red: 1, green: 0.85, blue: 0.56, alpha: 1)
        spinner.center = CGPoint(x: view.bounds.midX, y: view.bounds.midY)
        spinner.autoresizingMask = [.flexibleTopMargin, .flexibleBottomMargin, .flexibleLeftMargin, .flexibleRightMargin]
        view.addSubview(spinner)
        spinner.startAnimating()
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard !started else { return }
        started = true
        lookup = Task { @MainActor [weak self] in
            let chosen = await CommerceEnvironment.current()
            guard !Task.isCancelled else { return }
            self?.openGame(chosen)
        }
        // StoreKit can be offline. A slow lookup must never make the game hang.
        DispatchQueue.main.asyncAfter(deadline: .now() + 4) { [weak self] in
            guard let self = self, !self.finished else { return }
            self.lookup?.cancel()
            self.openGame(CommerceEnvironment.receiptEnvironment())
        }
    }

    private func openGame(_ environment: CommerceEnvironment) {
        guard !finished, let window = view.window else { return }
        finished = true
        let game = FriendlyVoiceViewController(nibName: nil, bundle: nil)
        game.commerceEnvironment = environment
        window.rootViewController = game
    }
}
