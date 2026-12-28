### Fixed
- `net`: whoever left a room just after their direct line to the relay had died stayed in it for the others for up to three seconds. Goodbyes now go over the WebSocket (`Wire.depart`).
