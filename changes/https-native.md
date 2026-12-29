### Added
- `plat.Ask`: a game asks a site over HTTPS, natively as in browsers, without waiting for it: `plat.Ask.start(url, headers: […])`, then `done()` once a frame, which gives a `plat.Answer` with `status`, `body`, `text()` and, when there is none, one sentence in `why()`. GET, POST, PUT and DELETE, with a limit for size and time. A native game gets its note for `realm.Pass.Signed` this way.
- Only `https://`, and `http://` to this machine for trying it, in Android apps made to try, too. Certificates are always checked, redirects are not followed, and no cookies are kept natively. The system asks with its own TLS (NSURLSession, WinHTTP, Java's HttpURLConnection, `fetch`), so games get no larger and bring nothing along.
### Known limits
- `plat.Ask` on Linux needs the player's libcurl (`libcurl.so.4`), which nearly every desktop has; without it `why()` says so. Tried on Linux, natively on Windows, in Chromium, and on one Android phone, in Chrome and as an app. Nobody has tried it on an iPhone as an app.
- In a browser another site than the page's own has to allow the page (CORS), and a certificate that is refused looks like a site that cannot be reached.
