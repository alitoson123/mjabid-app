import Capacitor
import UIKit

final class FriendlyVoiceViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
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
