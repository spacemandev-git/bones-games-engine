# ws: WebSockets and UDP, in Blood

For servers with thousands of connections and for native clients. RFC 6455 on TCP and plain packets on UDP, both on one port number.
Knows nothing of games: `net`, `realm` and `tools/relay` build on it.

```blood
let s = ws.Server.open(ws.ServerDesc { port: 24700, lan: true })?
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

let c = ws.Client.dial("ws://127.0.0.1:24700")   // waits for the name lookup, for nothing else
c.poll(now, mut messages)                        // every frame
if c.state() == .Open { let _ = c.send(data) }
```

- `send` and `udp_send` write nothing by themselves: the next `wait` or `flush` gives everything that waits for a connection to the system in
  one call, for many connections on several threads. A server with ticks calls `cork()` after its `flush()`; then `wait` holds back until the next `flush()`.
- What many get alike: `ws.frame` it once, and `Server.pass` it to each without a copy.
- `Closed` comes exactly once for every `Opened`, also after your own `close`. After it, or after `close`, nothing more comes from that id.
- Files on the same port: `ServerDesc { pages: [ws.Page.new("index.html", ws.kind_of("index.html"), bytes)] }`. They lie in memory, packed with gzip where that helps, and only these paths exist, so nobody asks their
  way out of a folder. GET and HEAD, `ETag` and 304; `page_head` holds more header lines for all of them. Everything else is still greeted as a WebSocket.
- UDP packets carry any sender's address that somebody wrote on them. Prove a sender before answering with more than was asked.
- **Direct lines to browsers** beside their WebSockets (WebRTC, [rtc](../rtc/README.md)): `ws.Lines.open(address, stun, port, lan, most)` finds out where browsers reach the UDP port (`ws.Reach`); a card that came by WebSocket goes to `meet`, and what that gives goes back.
  Datagrams for which `rtc.is_ours` holds go to `take`, then look into `host.mail`; `post(now, mut s, true)` every 10 to 50 ms. `words()` tells the owner. `realm` and `tools/relay` do it like this.
- In the package: `Dep { name: "ws", caps: [.Net, .Clock, .Random, .Scheduler], allow_ffi: true }` and `ffi: Ffi {}`. A `main` provides
  `std.sys.Host, std.tasks.PoolTasks, std.os.Libc`.

## Not there
- **`wss://`.** Put a TLS proxy before the server (`engine/net/README.md` shows how). Blood has TLS of its own, but its crypto and TLS are early
  and nobody has audited them; do not trust secrets to them. So a native client speaks `ws://` only, and what needs to be private has to be
  sealed before it is sent, as `net.Session` does.
- Compression (`permessage-deflate`): an offer of it is left unanswered, as the standard allows.
- IPv6 on the server's side. The client takes both.
- Many UDP packets in one call to the system. Tried with Linux's `sendmmsg` and `recvmmsg`, 64 at a time over loopback, load average 50 to 60: 1,046 ns
  a packet instead of 1,078 to send, 174 instead of 179 to receive. The system's work for each packet is what costs, so they go out one by one on several threads.
- Windows passes all tests but two: whoever resets a connection there is not always heard to the end (docs/WINDOWS.md). macOS passes all tests here and carried 300 players of `realm`; how it does with thousands nobody has measured. There one thread sends all datagrams, because the system refuses the others while one sends through the same socket.

## Limits
Each has a test that reaches it: `hostile_tests.blood`, `socket_tests.blood`, `rfc_tests.blood`, and `tools/test/relay.mjs` for the last. The names are fields of `ServerDesc`.

| What strangers can make grow | Default | Beyond it |
|---|---|---|
| connections in all | `connections` 4,096, at most 1,048,576 | hung up on, counted in `full` |
| who may connect at all | `allow`, empty: everybody | hung up on before anything is read, counted in `foreign`; they take nobody's place |
| connections from one address | `per_address` 32 | hung up on (behind a proxy: 429), counted in `crowded` |
| connections that have not finished their greeting | `greeting` 1,024 | the oldest of them has to go |
| time to greet; length of the request | `greet_ms` 5 s; 8 KB | hung up on; 431 |
| one message, in one piece or many | `max_message` 64 KB | closed, 1009. A length that is only claimed costs no memory |
| time for one message to arrive | `behind_ms` 10 s | closed, 1008 |
| bytes a second read from one connection, each message counted with 64 more | `rate` 2 MB | not read for a while; nothing is lost, the sender has to wait |
| bytes that wait for one connection | `max_waiting` 256 KB, and `send_buffer` 128 KB in the system | `send` returns false |
| **who is too slow:** the queue did not once run empty for | `behind_ms` 10 s | closed, 1008 |
| memory of all waiting and unfinished messages together | `memory` 256 MB | the largest connection of the address that holds most is closed, 1008 |
| silence | a ping after `ping_ms` 10 s | after `silent_ms` 30 s closed, 1006 |
| a goodbye that is not answered | `bye_ms` 2 s | hung up on |
| one datagram; datagrams that wait to go out | `max_datagram` 2 KB; 4 MB | thrown away; `udp_send` returns false |
| file handles of the process | `ulimit -n` | nobody is let in for 250 ms, counted in `starved`; the others go on |

`origins` names the pages that may connect; a program can still claim any. Behind a proxy set `proxy`, or all its users count as one address.

Linux keeps a table of all connections when a firewall is on (`net.netfilter.nf_conntrack_max`, often 262,144; each counts for up to two
minutes after its end). Full, it drops packets of the whole machine. Raise it for a server that strangers reach.

## Measured
On a Linux machine with 24 cores, over loopback, with `games/ws_load`; other work kept its load average at the number given, which is most of the 99 %.

| | | load |
|---|---|---|
| 3,000 clients, 30 echoes of 64 bytes a second each | 90,000 messages/s in and out, 32 % of one core (5 % outside the system), 9 MB, back after 0.15 ms (half), 4 ms (99 %) | 48 |
| 10,000 idle connections | 0.4 KB each, and 0.3 KB for each place that `connections` keeps ready; 1 % of a core | 62 |
| 3,000 clients, 20 ticks a second of 1,000 bytes to each: one tick's `flush` with 1, 4, 8 threads | 24 to 27, 16 to 17, 12 to 15 ms (median) | 54 |
| 20 good clients, alone | half 26 us, 99 % 0.7 ms | 33 to 46 |
| the same beside 10,000 connections that never greet, 1,024 allowed to | half 33 us, 99 % 5.6 ms; server 7 MB, 7 % of a core; all 20 got in at once | " |
| the same beside 50 clients that send empty messages as fast as they can | half 27 us, 99 % 5.6 ms; server 12 MB, 47 % of a core | " |
| reading one masked message of 32, 200, 1,200, 65,000 bytes | 17, 23, 35, 2,126 ns | 20 |

The bytes of any conversation may be cut anywhere: 300 random ones and 3,000 damaged ones give the same messages for every cut (`rfc_tests.blood`).
