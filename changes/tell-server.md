### Added
- `realm`: `--tell http://127.0.0.1:4318` (`REALM_TELL`, `RealmDesc.tell`) tells a Collector of OpenTelemetry how a server does: ticks, players, bytes, losses, saves, logins, changes of zone, and what went wrong. Nothing about players, only within your own network, and off unless you ask for it. Its document says how, and docs/TELEMETRY.md has a Collector that writes files.
- `ws.address_of(name, ms)`: the IPv4 address of a name, for a thread that must not wait long.

### Fixed
- `realm`: in the numbers of `--stats`, what a player by WebSocket had lost moved over to UDP once their connection broke.
