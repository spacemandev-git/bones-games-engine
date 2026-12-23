# rtc: straight from player to player

STUN (RFC 8489), pure: bytes go in, bytes come out. It tells a machine behind a router the address that others see.

```blood
let packet = rtc.stun_ask(id)                          // 12 random bytes; send it to a STUN server from the game's own UDP socket
if rtc.stun_address(packet, id) is .Some(a) { .. }     // a.ip, a.port: what the router made of that socket
if rtc.stun_answer(packet, ip, port) is .Some(reply) { .. }  // the server's part: send `reply` back to where `packet` came from
```
A server keeps nothing for it. The shortest question has 20 bytes and its answer 32, or 28 more with the headers of IP and UDP; the standard leaves no smaller one.
