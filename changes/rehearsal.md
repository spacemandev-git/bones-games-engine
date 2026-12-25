### Fixed
- `tools/fetch-native.sh`: SDL3 is built with as many compilers as the processors it may use. In a container or a shell held to a few, it started one for every core of the machine.
- `tools/pack.sh` makes releases for Linux on Debian and Ubuntu with their own Clang and GCC. It stopped with "unable to find libgcc_s.so.1"; only with the tools of conda-forge did it work.
