### Added
- `bones pack NAME --server`: the server of a shared world alone, one file of 3 to 4 MB without the renderer that starts in any Linux container (Debian, Alpine, an empty one), with `realm-data`, a Dockerfile and a README. Worlds made before 0.10 need `alone.blood`, four lines that the command shows. `bones pack NAME` without it is `tools/pack.sh`.
- `swarm visit url=… key=… game=…`: up to 60 players of any world at any address, each with an account if you like. With `restart=60` they stand still, you start the server again, and it says who is not back or not where they were.
