### Faster
- `tools/build-web.sh`: the linker's work is kept once for the whole machine (`~/.cache/bones/lto`, at most 2 GB; `BONES_LTO_CACHE=DIR` puts it elsewhere). A game that was built before, in whatever checkout, is linked with 0.4 instead of 50 to 90 seconds of processor, to the same bytes.
