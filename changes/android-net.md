### Fixed
- An Android app made to try (`bones phone start`) may talk to `http://127.0.0.1` and `localhost`, as `plat.Ask` allows, so a Collector on your computer hears it through `adb reverse`. Android refused it, and only the phone's log said so. Apps for a store still speak `https` alone.
