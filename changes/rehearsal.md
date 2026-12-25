### Fixed
- `tools/fetch-native.sh`: SDL3 is built with as many compilers as the processors it may use. In a container or a shell held to a few, it started one for every core of the machine.
