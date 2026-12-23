# ws: WebSockets and UDP, in Blood

For servers with thousands of connections and for native clients. RFC 6455 on TCP and plain packets on UDP, both on one port number.
Knows nothing of games: `net` and `realm` build on it. Work in progress; the table of limits and the measurements follow.

```blood
let s = ws.Server.open(ws.ServerDesc { port: 47900, lan: true })?
let events: Vec<ws.Event> = []
while running {
    s.wait(5, mut events)?                       // empties `events`; returns as soon as something happened, at the latest after 5 ms
    for e in events {
        match e {
            .Opened(id) => greet(id),
            .Message { id, data } => { let _ = s.send(id, data) }         // queued; false when too much is waiting
            .Datagram { from, data } => { let _ = s.udp_send(from, data) }
            .Closed { id, code, why } => forget(id),
            .Text { .. } => {}                   // only with `text: true`
        }
    }
}
s.stop()

let c = ws.Client.dial("ws://127.0.0.1:47900")   // waits for the name lookup, for nothing else
c.poll(now, mut messages)                        // every frame
if c.state() == .Open { let _ = c.send(data) }
```

- `send` writes nothing by itself: the next `wait` or `flush` gives everything that waits for a connection to the system in one call.
  A server with ticks calls `cork()` after its `flush()`, so that `wait` holds back until the next `flush()`.
- `Closed` comes exactly once for every `Opened`, also after your own `close`. After it, or after `close`, nothing more comes from that id.
- UDP packets carry any sender's address that somebody wrote on them. Prove a sender before answering with more than was asked.
- IPv4 only on the server's side. The client takes IPv6 as well.
- In the package: `Dep { name: "ws", caps: [.Net, .Clock, .Random, .Scheduler], allow_ffi: true }` and `ffi: Ffi {}`. A `main` provides `std.sys.Host, std.os.Libc`.
- No compression (`permessage-deflate`): an offer of it is left unanswered, as the standard allows.
