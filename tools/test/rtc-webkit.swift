// swift tools/test/rtc-webkit.swift URL: opens a page in the WebKit that Safari uses, behind all other windows, and prints what it says to
// `webkit.messageHandlers.say`. Ends when that begins with "done", or after 40 seconds. For `node tools/test/rtc.mjs --webkit`; macOS only.
import Cocoa
import WebKit

setvbuf(stdout, nil, _IOLBF, 0)
class Ear: NSObject, WKScriptMessageHandler {
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { print(m.body); if "\(m.body)".hasPrefix("done") { exit(0) } }
}
let app = NSApplication.shared, setup = WKWebViewConfiguration()
app.setActivationPolicy(.accessory)
setup.userContentController.add(Ear(), name: "say")
let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 200, height: 100), styleMask: [.titled], backing: .buffered, defer: false)
let view = WKWebView(frame: window.contentLayoutRect, configuration: setup)
window.contentView = view
window.orderBack(nil)
view.load(URLRequest(url: URL(string: CommandLine.arguments[1])!))
DispatchQueue.main.asyncAfter(deadline: .now() + 40) { print("FAIL WebKit: too late"); exit(1) }
app.run()
