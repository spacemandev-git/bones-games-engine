### Added
- `tools/bones phone … --system android`: a game as an Android app, with the same words as for iOS. It builds an `.apk` to try and an `.aab` for Google Play, starts games on a phone or in an emulator, films them and plays fingers, gestures, turns and a gamepad. `phone check` and `phone store` say what Google Play still wants; nothing is uploaded ([docs/PHONES_ANDROID.md](docs/PHONES_ANDROID.md)). Neither Gradle nor Android Studio is needed.
- `tools/fetch-native.sh android` brings SDL and wgpu for Android, checked by their sums.
- `tools/bones phone start` and `play` take `--env NAME=value`, as `run` does.

### Fixed
- A window whose colours can only be stored as RGBA, as on Android, gets its picture; before, only BGRA was tried.

### Known limits
- Apps for Android were tried in the emulator only, on no real phone. They need Vulkan 1.1 and Android 9.
- A game with C files of its own does not link for Android: Blood 0.0.25 has no `ffi` link for it.
