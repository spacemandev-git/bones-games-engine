### Changed
- `realm`: whoever comes in twice with one account leaves first. `World.leave` for the older connection is now called before `World.admit` for the new one; until now it came after, and a world that read the bag in `admit` could double it. If your world refuses the newcomer, the older connection is asked for again (`admit`, then `enter`). Worlds without `accounts` learn who somebody is only from `admit`: read what is kept in `enter`, not in `admit`.
- `realm`, `ws`: `--origins` keeps out other web pages, and no longer native games, which send no `Origin`. Use `World.admit` to keep out players.
- `realm`: `--proxy-from` with an address of IPv6 is refused in words. The server listens on IPv4 only, so it never matched.

### Added
- `realm.prepare() { … }`: put around what a program does before `serve`, such as making a map with `par` or `nav`. Then SIGTERM saves everybody. Without it `serve` writes a WARNING on Linux when a thread is there that a signal would kill; from 0.11 on it will not start then.
- `realm`: `--proxy-from` takes ranges (`172.16.0.0/12`) and `any`, and `--proxy-skip N` passes over the addresses that further proxies add. So 40 players behind two proxies count as 40.
- `realm`: `--tcp-bind WHERE` and `--udp-bind WHERE`, an address or a name for each, for hosts that want UDP on an address of its own.
- `realm.Store.tell_safe(uid, call, data)`: words that go out only when everything set so far is on the disk, such as "sold".
- `realm.World.known`: a world with ids of its own says who somebody is before the realm counts. So whoever takes over from themselves comes in when the world is full, and the older connection leaves before `admit`, as with an account.
- `realm.World.later`: a no of `admit` is only for now, and the player's game tries again by itself.
- `realm.Visit.silent`: milliseconds since the server said anything, for a sign on the screen and for tests.
- `realm.Visit.weather`: a bad line acted out, over UDP, WebRTC and WebSocket alike. New shared worlds take it from `BONES_LAG="120 20 5 1"`; yours does with `v.weather(net.Weather.parse(app.env("BONES_LAG") ?? ""))`.
- `ws.ranges`, `ws.Range`, `ws.listen_on`; `ServerDesc.tcp_bind`, `udp_bind`, `proxy_ranges`, `proxy_skip`.

### Fixed
- `realm`: after a server that was killed, players are back about a second after the next one listens. It says that it does not know them; until now they waited six seconds.
- `realm`: when two logins of one account cross on the way, the newer one stays.
- `realm`: a ban or a role for a guest, which does nothing, says so in the server's log.
- `start_world`: everybody's place is kept once a second, not only when they leave.

### Known limits
- `realm`: the warning about threads that a signal would kill exists on Linux only.
