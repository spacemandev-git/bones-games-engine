# p256: keys and signatures on P-256

Key pairs, shared secrets (ECDH) and signatures (ECDSA) on the curve that every browser knows, and the public key out of a certificate. Pure, no `caps`.
[`rtc`](../rtc/README.md) is made with it. **Nobody has audited it.** For a game's own secrets rather use X25519 and what else `std.crypto` has.

```blood
let ok = p256.p256_scalar_valid(secret)                  // 32 bytes nobody can guess; false, once in 2^32: draw again
p256.p256_public_into(secret, mut point)                 // 65 bytes: 4 and both coordinates
let s = p256.p256_shared(secret, their_point)?           // refuses what is not on the curve; `s.expose()`, then `s.wipe()`
let sign = p256.ecdsa_p256_sign(secret, digest)          // needs no random numbers (RFC 6979); in DER
p256.ecdsa_verify(.P256, point, digest, sign)?           // fails with `BadSignature`
let at = p256.cert_key(cert)?                            // where in a certificate its key stands, or `BadCert { why }`
```
`cert_key` looks at nothing but the key: not at names, dates or who signed. Use it only for a certificate whose fingerprint you know from elsewhere.

## Where it comes from
All but `cert.blood`, its tests and `same_tests.blood` is copied word for word from `tls` of Blood 0.0.22 (MIT, Copyright (c) 2026 Anomaly), without P-384
and what else is not needed, together with 52 of its tests: RFC 6979, and vectors of Project Wycheproof (Apache-2.0). `tls` itself wants to read files (`.Fs`),
for the certificates of the system, and everybody above would have had to allow that. Here it is needed only by the tests.

Do not edit the copy. `node tools/p256.mjs` compares it with the `tls` of the Blood in `package.lock` and names what differs; the suite `tools` runs that.
The version above is the only place that names it, and is compared too.
After a new Blood, `node tools/blood-version.mjs` makes the copy anew (`node tools/p256.mjs --write`): read what changed there, and test `p256` and `rtc`. `same_tests` holds the answers of both against each other.
