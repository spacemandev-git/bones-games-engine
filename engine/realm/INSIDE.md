# Inside realm

For whoever changes this package. How to use it stands in [README.md](README.md), how several processes share a world in [ZONES.md](ZONES.md).

| | |
|---|---|
| `gate.blood` | the server without sockets: whose packet it is, who is let in, limits, one tick in its parts |
| `serve.blood` | sockets, settings, the loop, the status line, a clean end |
| `lines.blood` | direct lines to browsers: cards in, cards out, packets to the gate |
| `visit.blood` | the player's side, native and in browsers |
| `accounts.blood`, `names.blood`, `pass.blood`, `limits.blood` | who somebody is, and what strangers may try |
| `store.blood` | records, and the thread that saves them |
| `engine/net` | `session.blood`, `porter.blood`: encryption and the server's door; `replicate.blood`, `snapshot.blood`: who sees what. No sockets, files or clocks: time comes in as milliseconds, chance as seeds |
| `engine/ws` | WebSockets and UDP for thousands of connections |

## Rules
- The server decides everything: clients send inputs and wishes, never results.
- Everything a stranger can make grow has a limit, a test that reaches it, and a line in the README's table.
- Work that grows with players × players is a bug. Work across players runs on `par.chunks` and gives the same bytes with any number of threads.
- Bytes that one thread fills and another frees come from `par.room` or `par.parcel`, or a server's memory grows for hours.
- Saving never holds up a tick.
- Keys are never written to disk by a player's game, and there is no switch that turns encryption off.
- Load runs share the kernel's table of connections with every program on the machine. Look at `/proc/sys/net/netfilter/nf_conntrack_count` before and after.

## Words on the wire
One session packet is one UDP packet, or one binary WebSocket message. Calls from 65000 are ours:

| Call | |
|---|---|
| 65527 to a player | the number of the no that follows, u16: `Visit.number` |
| 65528 | the card of a direct line, both ways, reliable; an empty one from the server: there are none here |
| 65530 | a snapshot, `net.CALL_SNAPSHOT` |
| 65531 | inputs, `Client.report` |
| 65529 to a player | the gate's word, reliable. Byte 0 says how: 0 in, 1 no, 2 not now, 3 the server stops, 4 came in elsewhere. After 0 follow the id (u32), ticks a second (u8), ticks from one snapshot to the next (u8), and with accounts the length of a new ticket (u8, may be 0), the ticket, the name; after the others words for the player |
| 65529 to the server | `GATE_OUT`, from `Visit.log_out`: the account's tickets end, and everybody in the world with it is sent away |

## A packet arrives at the server
```blood
let id = net.session_id(packet)
if sessions has id {
    if s.receive(now, packet) && from != route(id) && s.newest() { claim(id) = from }    // s.probe(now, claim(id), out) every 200 ms, sent there
    if s.proven(from) == .Some(true) { set route(id) = from; s.moved(from) }             // a broken WebSocket has no route: then at once
}
else { match porter.answer(now, from, packet) { .Reply(b) => send(from, b), .Welcome { session, hello } => admit, or session.close(why), .Drop => {} } }
```
## Coming back
There is no ticket to hand out and none to steal: a session *is* its number and its keys, and not the address or socket it came through.
Every packet carries the number, and only who holds the keys can seal one. So a player whose address changed, or whose WebSocket broke and was
dialled again, just goes on sending the same `Session` through the new way. The gate finds it by `session_id`, sees that the packet is real and the
newest, asks there for a number to be said back, and once that came, answers there from now on. Nothing that was told reliably is lost or comes twice.
- A session stays for `Limits.patience` (20 s) of silence. While the other end is silent it sends about one small packet a second, not the world.
- `moved` starts the speed anew and sends at most three times what came from the new address until somebody there has said back a number that
  only went to that address: neither a copied packet nor a player who forges a sender can point the server's stream at a stranger.
- `visit.blood` keeps the `Session` when a socket breaks and dials the socket again; it must not call `Session.dial` for that.
- A program that was closed, or a browser page loaded anew, has lost the keys: it dials again, and `World.admit` gives the same person the same
  uid (and closes the older session). Keys are never written to disk.

## A direct line beside the WebSocket
1. In the world, the player's side (`net.Beside`) opens a data channel and tells its card. Older servers do not know the call and say nothing; after three cards it stops asking.
2. `Realm.answer_cards` gives the card to `rtc.Host`, which makes a peer for this session's number and answers with ours. Where the browser says it is, is thrown away: it calls us. Both prints of certificates came through the session, so what
   arrives on the line is from this visitor and nobody else.
3. The first packet of the session on the line moves it there, `from` being `LINE | session id`, and the WebSocket is remembered as `home`. No question is asked first, unlike with a strange address: nobody else can be at the other end. The player's side
   goes over once it has heard something over this WebSocket, or the server would know no way home.
4. Either side that hears nothing on the line for a second goes home. `Session.moved` sends again what was on its way; numbers of packets see to it that nothing counts twice, and which way came first does not matter.
5. A WebSocket that breaks meanwhile is dialled again while the line goes on, and becomes the new `home` with its first packet.

## A recording
`record.blood` writes, `replay.blood` plays, `net/tape.blood` has what both need of a `net.Server`.
1. `Gate` tells its `Journal` before each call into the world: who asks to come in, enters, leaves, a message. After `World.tick` follows what each took with `input`: compared before and after, so `net.Server` itself knows nothing of a recording.
   Queues, losses and confirmations are not written, for a world cannot see them; the moment on the screen, which `shot` goes by, is.
2. The check of a tick is a handful of **plain sums** modulo a prime (`Server.sums`): sixteen heaps of things, each summed once as it is and once times the thing's id, and one sum for each number of `put`. If one thing differs, the quotient of the
   two differences of its heap is its id, and the difference of the number's sum is what to add to get what it was. So 200 bytes a tick tell which thing, which number and both values, without a copy of the world. With more differences than heaps only the numbers are named.
3. Once a second the bytes go through a queue to a thread that packs them (one zstd stream for each part, flushed) and appends them with length and checksum. The queue holds 20; when it is full, the recording ends. The world never waits.
4. A part begins with `World.save`, `Server.keep` and the store. The store is not copied for that: the writing thread keeps one of its own and is told what changes. While a recording runs, the store is therefore in memory twice.
5. The replay does what `Gate` does around each call (`look` before `enter`, `forget` after `leave`) and `Server.pass` instead of making snapshots. At the beginning of each later part it holds its own `World.save` against the recorded one.

Whatever `Gate` comes to do to the world or its `net.Server` between two ticks has to be told to the journal and done in `Replay.step` as well: the test "a recorded session plays again to the same" fails otherwise only if its small world notices.

## Logging in
**How a login and a tick stay apart.** A password costs about 15 ms of Argon2id, so its answer cannot be there when the session is welcomed. The
gate keeps such a visitor without a place in the world. After every tick `Realm.logins` (`Gate.ask`) hands new hellos to `Accounts.ask`, which answers
guests and tickets at once and gives passwords and signatures to threads through two bounded queues, and takes the answers that are there. Who is let in gets
`Guest.login` and goes through `Gate.admit` like everybody with the next tick. So a World never waits and never sees a password, a world without accounts
notices nothing (`who.uid` is 0), and taking over from an older connection stays as it was. `World.wishes` (may be left out) is asked in the same place:
`.Away`, `.Ban`, `.Role`. Then comes `store.pump`: an account, and what the tick changed, are one transaction.

**What is signed.** `Session.caller` is the passing key of whoever called: the same at both ends, never the same twice. A key login signs it together with the
server's key, so a server that a player visits can use the signature neither elsewhere nor later.

**Records:** `account/UID` (JSON, format of `Account`), `name/KEY` and `key/PUBLIC` hold a uid, `ban/ADDRESS`, `accounts/next`, `accounts/number`, `accounts/guests`. The
world may read them and must not write them. A field called `secret` is never shown by `realm-data`.

## Next
- `Visit` in a package of its own. Today a client that uses nothing but `Visit`
  has to grant the server's whole list of capabilities. The zones' player side has to move with it.
- A shorter wait after a change of address. Over UDP it is 150 to 250 ms where nothing gets lost: up to a tick each until the player speaks, is
  asked, and has answered. Asking again after 50 ms instead of 200 did not change it. Players who answer at once, not with their next packet,
  waited at most 201 and 154 ms in two runs, against 263 and 252. Asking sooner could only help where the question gets lost.
- A lower limit for the wait after losses. When no news comes of what was sent, the wait before it counts as lost doubles up to four times: from 150
  ms to 2.4 s on a fast line, to 10 s at most. Reliable messages that got lost wait that long, and snapshots too once the window is full.
- Accounts for worlds of several zones.
