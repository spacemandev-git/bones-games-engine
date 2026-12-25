// swift tools/test/safari.swift FOLDER [--only=NAME,NAME] [--pictures=DIR] [--cold] [--visits=2] [--plain] [--seconds=4] [--query=TEXT]
// Runs games in the WebKit that Safari uses, in a window of its own: all scenes of a site made by tools/build-site.sh, or one web build
// such as build/web/starter. Says for each whether it runs in a worker, when its first picture stood (it may be a loading screen),
// when the whole one did (no pipeline is drawn with for the first time after it), frame rate, threads and GPU errors. Ends with 1 when a
// scene has errors, no first picture, or a picture of one colour. macOS only; keep the screen on and the window in sight.
// The system keeps finished shaders, so only the first visit of all is a stranger's. --cold changes every shader by a hair, and no visit is helped.
// It is for times only: numbers that must agree between shaders no longer do, so land may show holes. Judge pictures without it.
// --visits=2 loads each scene twice; --plain leaves out the headers for threads, as GitHub Pages does: the second visit then has them from isolate.js.
// Games run on the page in Safari, and in a worker with --query=BONES_WORKER=1: a scene that does otherwise fails. With --visits=2 --plain too, for
// Safari 27 is strict about a worker's files on such a second visit.
import Cocoa
import Network
import WebKit

setvbuf(stdout, nil, _IOLBF, 0)
let args = CommandLine.arguments.dropFirst(), words = args.filter { !$0.hasPrefix("--") }
func option(_ n: String) -> String? { args.first { $0 == "--" + n || $0.hasPrefix("--\(n)=") }.map { String($0.dropFirst(n.count + 3)) } }
func quit(_ why: String) -> Never { FileHandle.standardError.write((why + "\n").data(using: .utf8)!); exit(2) }
guard let folder = words.first, words.count == 1 else { quit("usage: swift tools/test/safari.swift FOLDER [--only=NAME,NAME] [--pictures=DIR] [--cold] [--visits=2] [--plain] [--seconds=4] [--query=TEXT]") }
let files = FileManager.default, root = URL(fileURLWithPath: folder).standardizedFileURL
func isGame(_ u: URL) -> Bool { ["game.wasm", "game.wasm.gzip"].contains { files.fileExists(atPath: u.appendingPathComponent($0).path) } }
let only = option("only")?.split(separator: ",").map(String.init)
var scenes = isGame(root) ? [root] : ((try? files.contentsOfDirectory(at: root.appendingPathComponent("demo"), includingPropertiesForKeys: nil)) ?? []).filter(isGame).sorted { $0.path < $1.path }
scenes = scenes.filter { only?.contains($0.lastPathComponent) ?? true }
if scenes.isEmpty { quit("no game in \(folder): it needs game.wasm, or demo/NAME/game.wasm.gzip") }
let pictures = option("pictures").map { URL(fileURLWithPath: $0) }, visits = Int(option("visits") ?? "") ?? 1, seconds = Double(option("seconds") ?? "") ?? 4, plain = option("plain") != nil
if let p = pictures { try? files.createDirectory(at: p, withIntermediateDirectories: true) }

let page = """
<!doctype html><meta charset="utf-8"><title>Bones</title><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}canvas{width:100vw;height:100vh;display:block}</style><canvas id="c" tabindex="0"></canvas>
<script type="module">import{boot}from'./host.js';try{window.bones=await boot('./game.wasm',document.getElementById('c'),t=>seen.problems.push(t))}catch(e){seen.problems.push(String(e.message||e))}</script>
"""
// For --cold, on the page and in the game's worker. A comment would not do: WebKit's own translation drops it, and the cache behind sees the same text.
let chill = option("cold") == nil ? "" : """
if (globalThis.GPUDevice) { const make = GPUDevice.prototype.createShaderModule; GPUDevice.prototype.createShaderModule = function (d) { return make.call(this, { ...d, code: d.code.replace(/(?<![\\w.])(\\d+\\.\\d+)(?=[^\\w.]|f\\b)/g, x => +x ? (+x * (1 - 1e-6 * (1 + 8 * Math.random()))).toPrecision(9).replace(/^(\\d+)$/, '$1.0') : x) }) } }
"""
// Runs in the page before anything else.
let watch = """
{ const s = window.seen = { problems: [], said: '', first: 0, whole: 0, smooth: 0, made: 0 }, now = () => performance.now(); let device, last = 0, at = 0, fresh = false; const used = new WeakSet()
addEventListener('error', e => s.problems.push(e.message)); addEventListener('unhandledrejection', e => s.problems.push(String(e.reason)))
for (const n of ['error', 'info']) { const f = console[n]; console[n] = (...a) => { if (s.said.length < 600 && (n === 'error' || /a long start|own thread/.test(a[0]))) s.said += a.join(' ') + '\\n'; f(...a) } }
if (window.GPUAdapter) { const ask = GPUAdapter.prototype.requestDevice, next = GPUCanvasContext.prototype.getCurrentTexture
  GPUAdapter.prototype.requestDevice = async function (d) { return device = await ask.call(this, d) }
  GPUCanvasContext.prototype.getCurrentTexture = function () { if (!s.asked || fresh) { s.asked = true; fresh = false; setTimeout(() => device.queue.onSubmittedWorkDone().then(() => { s.whole = now(); s.first ||= s.whole })) } return next.call(this) }
  // The host also writes commands that it does not send, to see which pipelines they need: only finished ones count.
  const E = GPUCommandEncoder.prototype, end = E.finish; E.finish = function (d) { for (const x of this.uses ?? []) if (!used.has(x)) { used.add(x); fresh = true } return end.call(this, d) }
  for (const n of ['beginRenderPass', 'beginComputePass']) { const f = E[n]; E[n] = function (d) { const p = f.call(this, d); p.uses = this.uses ??= []; return p } }
  for (const p of [GPURenderPassEncoder.prototype, GPUComputePassEncoder.prototype]) { const f = p.setPipeline; p.setPipeline = function (x) { this.uses.push(x); return f.call(this, x) } }
  for (const n of ['createTexture', 'createRenderPipelineAsync', 'createComputePipelineAsync', 'createRenderPipeline', 'createComputePipeline']) { const f = GPUDevice.prototype[n]; GPUDevice.prototype[n] = function (d) { if (n !== 'createTexture' || now() - s.whole < 1e4) s.made = now(); return f.call(this, d) } } }
// Smooth: since then no frame has kept the next one waiting for a quarter of a second, and no texture or pipeline was made: loading is over, and the game has found its resolution.
// A game in a worker draws where this page cannot look: there its own count of pictures and `busy` tell.
const look = () => { const b = window.bones, n = b?.frames ?? 0, t = now(); if ((b?.worker || b?.device?.webgl) && n) { s.first ||= t; if (b.busy() || !s.whole) s.whole = t } if (n !== last) { if (!last || t - at > 250) s.smooth = t; last = n; at = t } requestAnimationFrame(look) }; requestAnimationFrame(look)
window.state = () => ({ now: now(), first: s.first, whole: s.whole, smooth: Math.max(s.smooth, s.made), still: now() - at, frames: last, errors: window.bones?.errors() ?? 0, text: s.said, threads: window.bones?.threads?.() ?? 1, worker: !!window.bones?.worker, problems: s.problems }) }
"""

func gunzip(_ u: URL) -> Data? { let p = Process(), o = Pipe(); p.executableURL = URL(fileURLWithPath: "/usr/bin/gunzip"); p.arguments = ["-c", u.path]; p.standardOutput = o; try? p.run(); let d = o.fileHandleForReading.readDataToEndOfFile(); p.waitUntilExit(); return p.terminationStatus == 0 ? d : nil }
/// What stands at an address. The first part of the path is the number of a scene.
func content(_ path: String) -> Data? {
    let part = path.split(separator: "/", omittingEmptySubsequences: false).map(String.init)
    guard part.count > 2, let k = Int(part[1]), scenes.indices.contains(k), !part.contains("..") else { return nil }
    let name = part[2...].joined(separator: "/"), u = scenes[k].appendingPathComponent(name)
    if name.isEmpty { return page.data(using: .utf8) }
    if let d = try? Data(contentsOf: u) { return name == "host.js" && !chill.isEmpty ? Data("if (typeof document === 'undefined') { \(chill) }\n".utf8) + d : d }
    if name == "isolate.js" { return try? Data(contentsOf: root.appendingPathComponent(name)) }
    return files.fileExists(atPath: u.path + ".gzip") ? gunzip(URL(fileURLWithPath: u.path + ".gzip")) : nil
}
func answer(_ c: NWConnection, _ got: Data) {
    c.receive(minimumIncompleteLength: 1, maximumLength: 65536) { d, _, done, e in
        let all = got + (d ?? Data())
        guard let end = all.range(of: Data("\r\n\r\n".utf8)) else { if done || e != nil { c.cancel() } else { answer(c, all) }; return }
        let line = String(decoding: all[..<end.lowerBound], as: UTF8.self).split(separator: " "), path = line.count > 1 ? String(line[1].split(separator: "?")[0]).removingPercentEncoding ?? "" : ""
        let body = content(path), kind = ["js": "text/javascript", "wasm": "application/wasm", "html": "text/html"][path.hasSuffix("/") ? "html" : (path as NSString).pathExtension] ?? "application/octet-stream"
        let head = "HTTP/1.1 \(body == nil ? "404 Not Found" : "200 OK")\r\nContent-Type: \(kind)\r\nContent-Length: \(body?.count ?? 0)\r\nCache-Control: no-store\r\nConnection: close\r\n" + (plain ? "" : "Cross-Origin-Opener-Policy: same-origin\r\nCross-Origin-Embedder-Policy: require-corp\r\n") + "\r\n"
        c.send(content: Data(head.utf8) + (body ?? Data()), completion: .contentProcessed { _ in c.cancel() })
    }
}
let server = try! NWListener(using: .tcp, on: .any)
server.newConnectionHandler = { $0.start(queue: .global()); answer($0, Data()) }

final class Runner: NSObject, NSApplicationDelegate, WKNavigationDelegate {
    var window: NSWindow!, view: WKWebView!, scene = 0, visit = 1, bad = 0, from: (now: Double, frames: Double)?, dead = false, began = Date()
    func applicationDidFinishLaunching(_: Notification) {
        window = NSWindow(contentRect: NSRect(x: 40, y: 40, width: 1280, height: 720), styleMask: [.titled], backing: .buffered, defer: false); window.level = .floating
        server.stateUpdateHandler = { if case .ready = $0 { DispatchQueue.main.async { self.open() } } }; server.start(queue: .global())
    }
    /// A new visitor for every scene: nothing is left of the one before but the shaders the system keeps.
    func open() {
        if visit == 1 {
            let c = WKWebViewConfiguration(); c.websiteDataStore = .nonPersistent(); c.userContentController.addUserScript(WKUserScript(source: watch + chill, injectionTime: .atDocumentStart, forMainFrameOnly: true))
            view = WKWebView(frame: NSRect(x: 0, y: 0, width: 1280, height: 720), configuration: c); view.navigationDelegate = self; window.contentView = view; window.orderFrontRegardless()
        }
        from = nil; dead = false; began = Date(); let q = option("query") ?? ""
        view.load(URLRequest(url: URL(string: "http://localhost:\(server.port!.rawValue)/\(scene)/" + (q.isEmpty ? "" : "?" + q))!)); again()
    }
    func webViewWebContentProcessDidTerminate(_: WKWebView) { dead = true }
    func again() { DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { self.look() } }
    func look() {
        if dead { return say(nil, "the page was ended by the system", false) }
        view.evaluateJavaScript("window.state?.()") { r, _ in
            guard let s = r as? [String: Any], let now = s["now"] as? Double, let first = s["first"] as? Double, let smooth = s["smooth"] as? Double, let frames = s["frames"] as? Double else {
                return Date().timeIntervalSince(self.began) > 120 ? self.say(nil, "the page does not answer", false) : self.again() }
            let problems = s["problems"] as? [String] ?? []
            if !problems.isEmpty { return self.say(s, problems.joined(separator: "; "), false) }
            if now > 120_000 { return self.say(s, first == 0 ? "no picture after two minutes" : "never ran smoothly for two seconds", false) }
            if s["errors"] as? Double ?? 0 > 0, first > 0, now - first > 10_000 { return self.say(s, "errors", false) }
            // Two seconds without a pause, then the frames are counted.
            if first == 0 || smooth == 0 || now - smooth < 2000 || s["still"] as? Double ?? 0 > 250 { self.from = nil; return self.again() }
            guard let a = self.from else { self.from = (now, frames); return self.again() }
            if now - a.now < seconds * 1000 { return self.again() }
            let rate = (frames - a.frames) * 1000 / (now - a.now), errors = s["errors"] as? Double ?? 0
            self.view.takeSnapshot(with: nil) { image, _ in
                let bits = image?.tiffRepresentation.flatMap(NSBitmapImageRep.init(data:)), flat = bits.map(self.isFlat) ?? true
                if let p = pictures, let png = bits?.representation(using: .png, properties: [:]) { try? png.write(to: p.appendingPathComponent(scenes[self.scene].lastPathComponent + (self.visit > 1 ? "-\(self.visit)" : "") + ".png")) }
                self.say(s, String(format: "%.0f frames a second", rate) + (flat ? ", the picture is one flat colour" : ""), errors == 0 && !flat)
            }
        }
    }
    func isFlat(_ b: NSBitmapImageRep) -> Bool {
        let one = b.colorAt(x: 0, y: 0); for y in stride(from: 0, to: b.pixelsHigh, by: 37) { for x in stride(from: 0, to: b.pixelsWide, by: 41) where b.colorAt(x: x, y: y) != one { return false } }
        return true
    }
    func say(_ s: [String: Any]?, _ what: String, _ ok: Bool) {
        let home = s?["worker"] as? Bool ?? false, asked = (option("query") ?? "").split(separator: "&").contains("BONES_WORKER=1"), astray = s != nil && home != asked, ok = ok && !astray
        let t = { (k: String) in s?[k] as? Double ?? 0 }, first = t("first"), text = (s?["text"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines); bad += ok ? 0 : 1
        print("\(ok ? "ok  " : "FAIL") \(scenes[scene].lastPathComponent)\(visits > 1 ? ", visit \(visit)" : ""): " + (first > 0 ? String(format: "first picture after %.1f s, whole after %.1f s, ", first / 1000, t("whole") / 1000) : "no picture, ")
            + "\(what), \(home ? "in a worker" : "on the page")\(astray ? asked ? ", THOUGH A WORKER WAS ASKED FOR" : ", THOUGH NOBODY ASKED FOR IT" : ""), \(Int(t("threads"))) thread\(t("threads") == 1 ? "" : "s"), \(Int(t("errors"))) GPU errors" + (text.isEmpty ? "" : "\n     " + text))
        visit += 1; if visit > visits { visit = 1; scene += 1 }
        if scene == scenes.count { exit(bad > 0 ? 1 : 0) }
        open()
    }
}
let app = NSApplication.shared, runner = Runner()
app.delegate = runner; app.setActivationPolicy(.accessory); app.run()
