// Gamepads, joysticks and wheels: eight places. A device that comes back finds the place it had. web/host.js does the same with the same numbers.
#include "bones_host.h"
#include <SDL3/SDL.h>
#include <math.h>
#include <string.h>
#define PADS 8
#define RAW 96 // axes, then buttons, then four buttons for each hat
// `g` for what SDL knows as a gamepad, `j` always. `key` outlives the visit. `map` is a player's own: source, from, to for each of the 21 numbers.
static struct { SDL_Gamepad *g; SDL_Joystick *j; SDL_JoystickID id; uint32_t stamp, calm; char key[96]; float map[63]; int mapped, wants, turns, stale; float gyro[3], accel[3]; } P[PADS];
static float script_pad[PADS][21]; static int scripted[PADS]; // pads played by a script or a tool; they last until the next poll
void bones_pads_poll(void) { memset(scripted, 0, sizeof scripted); for (int i = 0; i < PADS; i++) if (P[i].wants && ++P[i].stale > 1) { P[i].turns = 0; if (P[i].stale > 12) memset(P[i].gyro, 0, sizeof P[i].gyro); } }
void bones_plat_gamepad_set(uint32_t i, const float *v, size_t n) { if (i < PADS && n >= 21) { memcpy(script_pad[i], v, sizeof script_pad[i]); scripted[i] = 1; } }
static int there(uint32_t i) { return i < PADS && P[i].j; }
static void key_of(SDL_Joystick *j, char *o, size_t n) { const char *s = SDL_GetJoystickSerial(j); SDL_GUID g = SDL_GetJoystickGUID(j); SDL_GUIDToString(g, o, (int)n); size_t k = strlen(o); if (s) SDL_strlcpy(o + k, s, n - k); }
static void comes(SDL_JoystickID id) {
  static uint32_t stamps; int at = -1, any = 0; char key[96];
  for (int i = 0; i < PADS; i++) if (P[i].j) { any = 1; if (P[i].id == id) { if (!P[i].g && SDL_IsGamepad(id)) { P[i].g = SDL_OpenGamepad(id); P[i].stamp = ++stamps; } return; } }
  SDL_Joystick *j = SDL_OpenJoystick(id); if (!j) return;
  if (SDL_GetNumJoystickAxes(j) < 1 && !SDL_GetNumJoystickHats(j) && SDL_GetNumJoystickButtons(j) < 4) { SDL_CloseJoystick(j); return; }
  key_of(j, key, sizeof key);
  // Its old place; or the first one when nobody plays, for games that look at one pad only; or one nobody had, so that whoever dropped out finds theirs.
  for (int i = 0; i < PADS && at < 0; i++) if (!P[i].j && !strcmp(P[i].key, key)) at = i;
  if (at < 0 && !any) at = 0;
  for (int i = 0; i < PADS && at < 0; i++) if (!P[i].j && !P[i].key[0]) at = i;
  for (int i = 0; i < PADS && at < 0; i++) if (!P[i].j) at = i;
  if (at < 0) { SDL_CloseJoystick(j); return; }
  memset(&P[at], 0, sizeof P[at]); memcpy(P[at].key, key, sizeof key); P[at].j = j; P[at].id = id; P[at].stamp = ++stamps; if (SDL_IsGamepad(id)) P[at].g = SDL_OpenGamepad(id); SDL_SetJoystickPlayerIndex(j, at); }
static void goes(SDL_JoystickID id) { for (int i = 0; i < PADS; i++) if (P[i].j && P[i].id == id) { if (P[i].g) SDL_CloseGamepad(P[i].g); SDL_CloseJoystick(P[i].j); P[i].g = NULL; P[i].j = NULL; P[i].mapped = P[i].wants = 0; } }
// Nobody feels a game that is away: no motor runs on.
void bones_pads_still(void) { for (int i = 0; i < PADS; i++) if (P[i].j) { SDL_RumbleJoystick(P[i].j, 0, 0, 0); SDL_RumbleJoystickTriggers(P[i].j, 0, 0, 0); } }
void bones_pads_event(const SDL_Event *e) {
  if (e->type == SDL_EVENT_JOYSTICK_ADDED) comes(e->jdevice.which); else if (e->type == SDL_EVENT_GAMEPAD_ADDED) comes(e->gdevice.which); else if (e->type == SDL_EVENT_JOYSTICK_REMOVED) goes(e->jdevice.which);
  else if (e->type == SDL_EVENT_GAMEPAD_SENSOR_UPDATE) for (int i = 0; i < PADS; i++) if (P[i].wants && P[i].id == e->gsensor.which) {
    if (e->gsensor.sensor == SDL_SENSOR_ACCEL) memcpy(P[i].accel, e->gsensor.data, sizeof P[i].accel);
    // The mean of all turns since the last frame: none is lost between two pictures.
    if (e->gsensor.sensor == SDL_SENSOR_GYRO) { if (P[i].stale) { P[i].stale = 0; P[i].turns = 0; } int n = P[i].turns++; for (int k = 0; k < 3; k++) P[i].gyro[k] = (P[i].gyro[k] * n + e->gsensor.data[k]) / (n + 1); } } }
static float unit(Sint16 v) { return v < -32767 ? -1 : v / 32767.0f; }
static int raw(int i, float *o, int cap, int *axes) { SDL_Joystick *j = P[i].j; int a = SDL_GetNumJoystickAxes(j), b = SDL_GetNumJoystickButtons(j), h = SDL_GetNumJoystickHats(j), n = 0; if (a < 0) a = 0; if (a > 32) a = 32; if (b < 0) b = 0; if (h < 0) h = 0;
  for (int k = 0; k < a && n < cap; k++) o[n++] = unit(SDL_GetJoystickAxis(j, k)); if (axes) *axes = n; for (int k = 0; k < b && n < cap; k++) o[n++] = SDL_GetJoystickButton(j, k);
  for (int k = 0; k < h && n + 3 < cap; k++) { Uint8 s = SDL_GetJoystickHat(j, k); o[n++] = !!(s & SDL_HAT_UP); o[n++] = !!(s & SDL_HAT_DOWN); o[n++] = !!(s & SDL_HAT_LEFT); o[n++] = !!(s & SDL_HAT_RIGHT); } return n; }
// Everything the device has, as it is: axes, then buttons. Answers their number, and 256 times how many of them are axes; 0 when absent.
uint32_t bones_plat_pad_raw(uint32_t i, float *o, size_t n) { if (!there(i)) return 0; float v[RAW]; int a = 0, k = raw((int)i, v, RAW, &a); if ((size_t)k > n) k = (int)n; if (k) memcpy(o, v, (size_t)k * 4); if (a > k) a = k; return (uint32_t)(k | a << 8); }
// 63 numbers: for each of the 21 where it comes from (-1 nowhere, 1000 more for a hat on one axis), and which two values are its 0 and its 1. Fewer take the map away.
void bones_plat_pad_map(uint32_t i, const float *m, size_t n) { if (!there(i)) return; P[i].mapped = n >= 63; if (n >= 63) memcpy(P[i].map, m, sizeof P[i].map); }
static float pick(const float *v, int n, const float *m, int k) { if (!(m[0] >= 0 && m[0] < 2000)) return 0; int s = (int)m[0], hat = s >= 1000; s %= 1000; if (s >= n) return 0; float x = v[s];
  if (hat) { float d = fabsf(x - m[2]), q = 16.0f / 7; if (d > q / 2) d = q - d; return x < 1.1f && d < 0.4f; }
  float w = m[2] - m[1]; if (!(fabsf(w) > 0.01f)) return 0; x = (x - m[1]) / w; float lo = k < 4 ? -1 : 0; return x > lo ? x < 1 ? x : 1 : lo; }
// 6 axes (lx, ly, rx, ry, lt, rt) then 15 buttons as 0/1. Returns 0 when absent.
int32_t bones_plat_gamepad(uint32_t i, float *o, size_t n) {
  if (i < PADS && scripted[i] && n >= 21) { memcpy(o, script_pad[i], sizeof script_pad[i]); return 1; } if (!there(i) || n < 21) return 0;
  if (P[i].g && !P[i].mapped) { for (int a = 0; a < 6; a++) o[a] = unit(SDL_GetGamepadAxis(P[i].g, a)); for (int b = 0; b < 15; b++) o[6 + b] = SDL_GetGamepadButton(P[i].g, b); return 1; }
  float v[RAW]; int a = 0, k = raw((int)i, v, RAW, &a);
  if (P[i].mapped) { for (int q = 0; q < 21; q++) o[q] = pick(v, k, P[i].map + q * 3, q); return 1; }
  // Nobody knows it: one stick and four buttons, enough to walk through a menu to the page that asks. An axis counts once it was seen at rest.
  memset(o, 0, 21 * 4); for (int q = 0; q < 2 && q < a; q++) { if (fabsf(v[q]) < 0.25f) P[i].calm |= 1u << q; if (P[i].calm >> q & 1) o[q] = v[q]; } for (int q = 0; q < 4 && a + q < k; q++) o[6 + q] = v[a + q]; return 1; }
// family (as `SDL_GamepadType`), vendor, product, what it can (see `app.PadInfo`), battery in percent or 255, power (0 unknown, 1 battery, 2 none, 3 charging, 4 full),
// axes, buttons, a number that is new each time a device comes. Copies the name and answers its length, -1 when absent.
int32_t bones_plat_pad_info(uint32_t i, uint32_t *o, size_t on, uint8_t *name, size_t n) { if (!there(i) || on < 9) return -1; SDL_Joystick *j = P[i].j; SDL_PropertiesID q = SDL_GetJoystickProperties(j); float v[RAW]; int a = 0, k = raw((int)i, v, RAW, &a), pct = -1; SDL_PowerState w = SDL_GetJoystickPowerInfo(j, &pct); uint32_t can = 0;
  const char *yes[] = { SDL_PROP_JOYSTICK_CAP_RUMBLE_BOOLEAN, SDL_PROP_JOYSTICK_CAP_TRIGGER_RUMBLE_BOOLEAN, SDL_PROP_JOYSTICK_CAP_RGB_LED_BOOLEAN, SDL_PROP_JOYSTICK_CAP_PLAYER_LED_BOOLEAN }; for (int b = 0; b < 4; b++) if (SDL_GetBooleanProperty(q, yes[b], false)) can |= 1u << b;
  if (P[i].g) { can |= 128; if (SDL_GamepadHasSensor(P[i].g, SDL_SENSOR_GYRO)) can |= 16; if (SDL_GamepadHasSensor(P[i].g, SDL_SENSOR_ACCEL)) can |= 32; if (SDL_GetNumGamepadTouchpads(P[i].g) > 0) can |= 64; } if (P[i].mapped) can |= 256;
  o[0] = P[i].g ? (uint32_t)SDL_GetRealGamepadType(P[i].g) : 0; o[1] = SDL_GetJoystickVendor(j); o[2] = SDL_GetJoystickProduct(j); o[3] = can; o[4] = pct >= 0 && pct <= 100 ? (uint32_t)pct : 255; o[5] = w > 0 ? (uint32_t)w : 0; o[6] = (uint32_t)a; o[7] = (uint32_t)(k - a); o[8] = P[i].stamp;
  const char *s = SDL_GetJoystickName(j); size_t l = s ? strlen(s) : 0; if (l > n) l = n; if (l) memcpy(name, s, l); return (int32_t)l; }
// Turning (radians a second about x, y, z), pull (metres a second squared), and the first finger on a touchpad (1 when down, x and y from 0 to 1). Answers which are there, as in `can`.
// The first call switches the sensors on: they cost the device's battery.
uint32_t bones_plat_pad_motion(uint32_t i, float *o, size_t n) { if (!there(i) || !P[i].g || n < 9) return 0; SDL_Gamepad *g = P[i].g; uint32_t has = 0; memset(o, 0, 9 * 4); int gy = SDL_GamepadHasSensor(g, SDL_SENSOR_GYRO), ac = SDL_GamepadHasSensor(g, SDL_SENSOR_ACCEL);
  if (!P[i].wants) { P[i].wants = 1; if (gy) SDL_SetGamepadSensorEnabled(g, SDL_SENSOR_GYRO, true); if (ac) SDL_SetGamepadSensorEnabled(g, SDL_SENSOR_ACCEL, true); }
  if (gy) { has |= 16; memcpy(o, P[i].gyro, 12); } if (ac) { has |= 32; memcpy(o + 3, P[i].accel, 12); }
  if (SDL_GetNumGamepadTouchpads(g) > 0) { bool down = false; float x = 0, y = 0; has |= 64; if (SDL_GetGamepadTouchpadFinger(g, 0, 0, &down, &x, &y, NULL)) { o[6] = down; o[7] = x; o[8] = y; } } return has; }
static Uint16 share(float f) { return f > 0 ? (Uint16)((f < 1 ? f : 1) * 65535) : 0; }
void bones_plat_pad_rumble(uint32_t i, const float *f, size_t n, uint32_t ms) { if (!there(i) || n < 4) return; SDL_RumbleJoystick(P[i].j, share(f[0]), share(f[1]), ms); if (SDL_GetBooleanProperty(SDL_GetJoystickProperties(P[i].j), SDL_PROP_JOYSTICK_CAP_TRIGGER_RUMBLE_BOOLEAN, false)) SDL_RumbleJoystickTriggers(P[i].j, share(f[2]), share(f[3]), ms); }
void bones_plat_rumble(uint32_t i, float lo, float hi, uint32_t ms) { if (there(i)) SDL_RumbleJoystick(P[i].j, share(lo), share(hi), ms); }
// The light bar (0xrrggbb), and which of the player lights is on.
void bones_plat_pad_light(uint32_t i, uint32_t rgb, uint32_t player) { if (!there(i)) return; SDL_SetJoystickLED(P[i].j, (Uint8)(rgb >> 16), (Uint8)(rgb >> 8), (Uint8)rgb); if (SDL_GetJoystickPlayerIndex(P[i].j) != (int)player) SDL_SetJoystickPlayerIndex(P[i].j, (int)player); }
