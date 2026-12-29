# What players' machines tell you

How fast does your game run on cards you do not own? Where do players lose, and where does it break off? A game can tell you, if you want it to and the player agrees. **Bones sends nothing unless you give an address and the player says yes.** It goes to your address, never to us.

## In the game
```blood
const TELLS: str = """
    to https://tell.example.org
    version 1.2
    died level by    where you lost, and to what
    coins            how many coins you found
    """
kit.KitDesc { title: "My game", tells: TELLS }

g.k.tell.event("died", "level=$level by=${foe.kind}")
g.k.tell.count("coins")
```
A line of TELLS is a name, its facts, two spaces or more, and words for the player. What stands in no line is never sent, and `bones check` tells you with its line. It also finds a call that hands over what a player typed: that may be a name or an address, so tell its length instead. All calls, and a game without `kit`: [telemetry](../engine/telemetry/README.md).

**By itself** comes: how long the start took, picture times, stops, quality, memory, faults of the graphics card, rounds begun, won and lost, and that the game broke off the last time. Each letter says which game and version, the system, the family of the graphics card, and window and memory roughly.

**What players see.** After the first round the title asks once, with two buttons that look alike. *What is sent* shows every line of TELLS, the address, and the last letter word for word. The switch stays in the settings, and a no in one tab or window holds in all of them. Before a yes nothing is even written down. No number lasts from one start to the next: you see starts, not people. How long somebody has played comes as first day, first week, first month or later, **counted from the day they said yes**.

`for children` as a line of TELLS: nobody is asked and nothing is sent.

## Try it at your desk
```sh
tools/bones run my_game --window --tell       # says all of it in words here; Ctrl-C ends the game
tools/bones run my_game --tell out.jsonl      # writes it to a file instead; with --web from a browser
tools/bones telemetry read out.jsonl          # sums it up
```
This works without an address and asks nobody, for the letters stay on your machine. The first comes after 15 seconds, then one round a minute, and the last when the game ends.

## A place for the letters
Any [OpenTelemetry](https://opentelemetry.io) Collector takes them. This one writes a file for each month and needs no database. It was tried with the official `otelcol` 0.167.0 for Linux, from [its releases](https://github.com/open-telemetry/opentelemetry-collector-releases/releases). Put your game's name, the address of your page and the folder in, and start it with `otelcol --config told.yaml`:

```yaml
receivers:
  otlp:
    protocols:
      http:
        endpoint: 127.0.0.1:4318
        max_request_body_size: 1048576
        # Browsers send only when the address of your page stands here; max_age lets a page that closes send without asking first. Not needed for programs and phones.
        cors: { allowed_origins: ["https://play.example.org"], exposed_headers: [Retry-After], max_age: 7200 }
processors:
  memory_limiter: { check_interval: 1s, limit_mib: 256 }
  # Anybody can write to an open address: letters of other names are thrown away.
  filter/mine:
    logs: { log_record: ['resource.attributes["service.name"] != "My game"'] }
    metrics: { metric: ['resource.attributes["service.name"] != "My game"'] }
    traces: { span: ['resource.attributes["service.name"] != "My game"'] }
  transform/month:
    log_statements: &month ['set(resource.attributes["fileexporter.path_segment"], FormatTime(Now(), "%Y-%m"))']
    metric_statements: *month
    trace_statements: *month
exporters:
  file:
    path: /var/lib/told/*.jsonl
    append: true          # without it a restart empties the file
    group_by: { enabled: true }
service:
  telemetry: { metrics: { level: none } }
  pipelines:
    logs: &all { receivers: [otlp], processors: [memory_limiter, filter/mine, transform/month], exporters: [file] }
    metrics: *all
    traces: *all
```
- **The last letter**: a closed tab still sends what waits. A browser that is ended as a whole may not, so up to a minute can be missing.
- **HTTPS** is the work of a web server in front, which hands `https://tell.example.org` on to `127.0.0.1:4318`. It has to let the header `Access-Control-Expose-Headers: Retry-After` through, or a browser cannot read how long to wait when you are busy.
- **Addresses of players**: this Collector writes none down. The web server in front does in most setups: switch its access log off for this address, or cut the addresses. That much any server sees: the address a letter comes from and, from a browser, its kind and languages. Cookies and the address of your page stay out of it.
- **Delete what is old**, every day: `find /var/lib/told -name '*.jsonl' -mtime +90 -delete`
- **For Prometheus** use `otelcol-contrib` and put `deltatocumulative` in front of it: games send what came since the last letter, Prometheus wants totals that run on. Servers send those already.
- **A server of yours** tells too, to a Collector on the same machine: [realm](../engine/realm/README.md).

## Read it
```sh
tools/bones telemetry read /var/lib/told/*.jsonl
```
It says how many starts and by whom (first day … later), speed and stops for each system and card, rounds, your own events and numbers, where it broke off, and what was left out because too much waited. A letter that came twice counts once. `--json` has every row for a program of your own.

## Stores and the law
`bones phone check` says what to answer when your game has an address in TELLS, also in a package it is built on. Write TELLS as one text: what only the running game knows, the check can name but not judge. For Apple the app's privacy list names *Crash Data*, *Performance Data* and *Product Interaction*, not linked to a player and not for tracking. Google wants *Crash logs*, *Diagnostics* and *App interactions*, collected and optional. If your own events tell more, declare more.

We give no legal advice. Read these, or ask somebody who knows, before you publish:
- **Europe**: to have a device send something needs a yes first ([EDPB, Guidelines 2/2023](https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)). Then a notice is due: what, what for, how long, who runs the machine. With a company that hosts it you need a contract.
- **Apple**: [App privacy details](https://developer.apple.com/support/app-privacy-on-the-app-store/). **Google**: [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469).
- **Children** often cannot say yes for themselves, and rules such as COPPA in the USA are strict. `for children` is the safe line.
