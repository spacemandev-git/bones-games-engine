// What the C files of the platform tell each other, and what gpu.c, which belongs to another package and repeats these lines, asks of them.
// The calls behind `Plat` and `Net` are declared in Blood; web/host.js answers the same ones in browsers. Keep both in step.
#pragma once
#include <stddef.h>
#include <stdint.h>
// Whoever has a graphics card gives five functions. `open`: 0 when it is ready for this window, else why not (-1 no card, -2 no device, -3 or -12 the
// window is of no use to it). `resize` ignores a size of 0. `size`: what the picture measures now, never 0. `lost`: the card was reset or removed, and
// nothing will be drawn any more. Without a card a window stays empty, and all else works.
void bones_plat_card(int32_t (*open)(uint32_t kind, void *display, void *window, uint32_t w, uint32_t h), void (*resize)(uint32_t w, uint32_t h), void (*size)(uint32_t *w, uint32_t *h), int (*lost)(void), void (*present)(uint32_t beats));
// Waits so many microseconds, exactly where the system can.
void bones_plat_rest(uint32_t us);
// Tells a tool that waits for the link how far the start has come.
void bones_link_start(uint32_t pipelines, int drawn);
// Says that something was made that takes time, such as a pipeline. `bones_plat_built` tells it on, once; reading a file counts too.
void bones_plat_making(void);
// Whoever can wait until the card has finished all it was given says how.
void bones_plat_card_idle(void (*idle)(void));
// Whoever can paint a picture while a game starts says how: `share` of it is done, from 0 to 1, and `density` pixels are a point of the screen. `own` is a picture of the game's own, RGBA, or NULL for ours. False when
// it is not worth going on: it took too long, or this picture stands and does not change.
void bones_plat_card_wait(int (*wait)(float share, float density, const uint8_t *own, int w, int h));
// Whoever can follow the picture into another window says how: with `window` NULL the old one goes, and nothing is shown until the next call brings one. 0 when that went well.
void bones_plat_card_move(int32_t (*move)(uint32_t kind, void *display, void *window));
// Android takes a window away on a thread of its own, and waits there while somebody holds it (window_android.h). `hold` gives the number of the window that is there, 0 for none; `let` follows in any case.
uint32_t bones_window_hold(void); void bones_window_let(void);
// For films, engine/video/native/film.c: where a file of the game really lies, and how many samples the sound device holds that `queued` does not count.
int bones_plat_asset_at(const uint8_t *p, size_t n, char *o, size_t cap); uint32_t bones_plat_audio_late(void);
