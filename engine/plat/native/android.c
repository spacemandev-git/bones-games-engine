// What only Android asks of a game: the way in, its log, its settings, and the files inside its package. Empty everywhere else.
// SDL's own activity opens the window and starts `SDL_main` on a thread; the only Java of ours is GameActivity.java and SDLInputConnection.java beside this file. docs/PHONES_ANDROID.md tells the whole way.
#if defined(__ANDROID__)
#include "bones_plat.h"
#include "window_android.h"
#include <SDL3/SDL.h>
#include <android/log.h>
#include <jni.h>
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

// Nobody sees what a program prints here, so each line goes to the system's log under the name `bones`: adb logcat -s bones
// It reads without a FILE, whose lock it would hold while it waits: `fflush(NULL)` at the end of a game would never come back.
static void *tell(void *from) {
  char l[1000]; size_t k = 0; ssize_t n;
  while ((n = read((int)(intptr_t)from, l + k, sizeof l - 1 - k)) > 0) {
    k += (size_t)n; char *at = l, *e; while ((e = memchr(at, '\n', k - (size_t)(at - l)))) { *e = 0; __android_log_write(ANDROID_LOG_INFO, "bones", at); at = e + 1; }
    k -= (size_t)(at - l); memmove(l, at, k); if (k == sizeof l - 1) { l[k] = 0; __android_log_write(ANDROID_LOG_INFO, "bones", l); k = 0; } }
  return NULL; }
static void log_on(void) { int p[2]; pthread_t t; if (pipe(p)) return; dup2(p[1], 1); dup2(p[1], 2); close(p[1]); setvbuf(stdout, NULL, _IOLBF, 0); setvbuf(stderr, NULL, _IOLBF, 0); if (!pthread_create(&t, NULL, tell, (void *)(intptr_t)p[0])) pthread_detach(t); }

// Settings, which are environment variables elsewhere, come as lines of `NAME=value` with whoever starts the game: am start … --es bones "BONES_COUNT=600".
// Any other app may start this one, so a release, which cannot be debugged, does not listen.
static void settings_in(void) {
  JNIEnv *e = SDL_GetAndroidJNIEnv(); jobject a = SDL_GetAndroidActivity(); if (!e || !a) return;
  jclass c = (*e)->GetObjectClass(e, a); jobject info = (*e)->CallObjectMethod(e, a, (*e)->GetMethodID(e, c, "getApplicationInfo", "()Landroid/content/pm/ApplicationInfo;"));
  jint flags = (*e)->GetIntField(e, info, (*e)->GetFieldID(e, (*e)->GetObjectClass(e, info), "flags", "I"));
  jobject in = (*e)->CallObjectMethod(e, a, (*e)->GetMethodID(e, c, "getIntent", "()Landroid/content/Intent;"));
  if (flags & 2 && in) { // FLAG_DEBUGGABLE
    jstring k = (*e)->NewStringUTF(e, "bones"), v = (*e)->CallObjectMethod(e, in, (*e)->GetMethodID(e, (*e)->GetObjectClass(e, in), "getStringExtra", "(Ljava/lang/String;)Ljava/lang/String;"), k);
    if ((*e)->ExceptionCheck(e)) { (*e)->ExceptionClear(e); v = NULL; }
    const char *s = v ? (*e)->GetStringUTFChars(e, v, NULL) : NULL; char *all = s ? strdup(s) : NULL, *rest = all, *l; if (s) (*e)->ReleaseStringUTFChars(e, v, s);
    while (all && (l = strsep(&rest, "\n"))) { char *is = strchr(l, '='); if (is && is > l) { *is = 0; setenv(l, is + 1, 1); } }
    free(all); }
  (*e)->DeleteLocalRef(e, a); }

// The start picture stands since the app was opened (GameActivity.java), so there is only taking it away.
void bones_cover(int on) {
  JNIEnv *e = SDL_GetAndroidJNIEnv(); jclass c = on || !e ? NULL : (*e)->FindClass(e, "bones/GameActivity"); if (c) { (*e)->CallStaticVoidMethod(e, c, (*e)->GetStaticMethodID(e, c, "uncover", "()V")); (*e)->DeleteLocalRef(e, c); }
  if (e && (*e)->ExceptionCheck(e)) (*e)->ExceptionClear(e); }

// GameActivity.java says when a window is there, and before one goes, on the system's thread.
uint32_t bones_window_hold(void) { return window_hold(); }
void bones_window_let(void) { window_let(); }
JNIEXPORT void JNICALL Java_bones_GameActivity_windowHere(JNIEnv *e, jclass c, jboolean here) { (void)e; (void)c; if (here) window_comes(); else if (!window_goes(3)) fprintf(stderr, "[bones] the window goes while the card still draws into it\n"); }

int main(int argc, char **argv); // the game's own
__attribute__((visibility("default"))) int SDL_main(int argc, char **argv) { log_on(); settings_in(); int r = main(argc, argv); fflush(NULL); return r; }

// Files of the game lie inside its package, where neither stat nor fopen looks. Full paths, such as fonts of the system, are files like any other.
int bones_asset_stat(const char *f, struct stat *st) {
  if (*f == '/') return stat(f, st);
  SDL_PathInfo i; memset(st, 0, sizeof *st); if (!SDL_GetPathInfo(f, &i) || i.type == SDL_PATHTYPE_NONE) return -1;
  st->st_mode = i.type == SDL_PATHTYPE_DIRECTORY ? S_IFDIR : S_IFREG; st->st_size = (off_t)i.size; return 0; }

// Draws one sign or word with the fonts of the system, as browsers do for their pages: engine/rhi/host.blood says what comes back. Its emoji are layers of outlines that `ui` does
// not read, and it knows which of its two hundred fonts has a letter.
int32_t bones_plat_font_ink(const uint8_t *p, size_t n, float em, uint32_t thick, float *f, size_t fn, uint8_t *o, size_t cap) {
  JNIEnv *e = SDL_GetAndroidJNIEnv(); jchar t[256]; jsize k = 0; const char *s = (const char *)p; size_t left = n; if (!e || fn < 6 || (*e)->PushLocalFrame(e, 24)) return -2;
  while (left && k < 254) { uint32_t c = SDL_StepUTF8(&s, &left); if (!c) break; if (c > 0xffff) { t[k++] = (jchar)(0xd7c0 + (c >> 10)); t[k++] = (jchar)(0xdc00 | (c & 1023)); } else t[k++] = (jchar)c; }
#define CLASS(v, name) jclass v = (*e)->FindClass(e, "android/graphics/" name)
#define ID(c, name, sig) (*e)->GetMethodID(e, c, name, sig)
  CLASS(P, "Paint"); CLASS(R, "Rect"); CLASS(B, "Bitmap"); CLASS(C, "Canvas"); CLASS(G, "Bitmap$Config"); CLASS(F, "Typeface"); jstring word = (*e)->NewString(e, t, k); int32_t got = -2;
  jobject pen = (*e)->NewObject(e, P, ID(P, "<init>", "(I)V"), 1), r = (*e)->NewObject(e, R, ID(R, "<init>", "()V")), face = (*e)->GetStaticObjectField(e, F, (*e)->GetStaticFieldID(e, F, thick ? "DEFAULT_BOLD" : "DEFAULT", "Landroid/graphics/Typeface;"));
  (*e)->CallVoidMethod(e, pen, ID(P, "setTextSize", "(F)V"), (double)em); (*e)->CallObjectMethod(e, pen, ID(P, "setTypeface", "(Landroid/graphics/Typeface;)Landroid/graphics/Typeface;"), face);
  float wide = (*e)->CallFloatMethod(e, pen, ID(P, "measureText", "(Ljava/lang/String;)F"), word); (*e)->CallVoidMethod(e, pen, ID(P, "getTextBounds", "(Ljava/lang/String;IILandroid/graphics/Rect;)V"), word, 0, k, r);
#define SIDE(name) (*e)->GetIntField(e, r, (*e)->GetFieldID(e, R, name, "I"))
  int x = 2 - SIDE("left"), y = 2 - SIDE("top"), w = x + SIDE("right") + 2, h = y + SIDE("bottom") + 2;
  if (!(*e)->ExceptionCheck(e) && w > 4 && h > 4 && w <= 1000 && h <= 400 && (size_t)(w * h * 4) <= cap) {
    jobject b = (*e)->CallStaticObjectMethod(e, B, (*e)->GetStaticMethodID(e, B, "createBitmap", "(IILandroid/graphics/Bitmap$Config;)Landroid/graphics/Bitmap;"), w, h, (*e)->GetStaticObjectField(e, G, (*e)->GetStaticFieldID(e, G, "ARGB_8888", "Landroid/graphics/Bitmap$Config;")));
    jobject c = b ? (*e)->NewObject(e, C, ID(C, "<init>", "(Landroid/graphics/Bitmap;)V"), b) : NULL; jintArray a = (*e)->NewIntArray(e, w * h);
    if (c && a) { (*e)->CallVoidMethod(e, c, ID(C, "drawText", "(Ljava/lang/String;FFLandroid/graphics/Paint;)V"), word, (double)x, (double)y, pen); (*e)->CallVoidMethod(e, b, ID(B, "getPixels", "([IIIIIII)V"), a, 0, w, 0, 0, w, h); }
    if (c && a && !(*e)->ExceptionCheck(e)) { jint *q = (*e)->GetIntArrayElements(e, a, NULL); int hue = 0; for (int i = 0; q && i < w * h; i++) { uint32_t v = (uint32_t)q[i]; o[i * 4] = (uint8_t)(v >> 16); o[i * 4 + 1] = (uint8_t)(v >> 8); o[i * 4 + 2] = (uint8_t)v; o[i * 4 + 3] = (uint8_t)(v >> 24); hue |= v >> 24 > 40 && (v & 0xffffff); }
      if (q) { (*e)->ReleaseIntArrayElements(e, a, q, JNI_ABORT); float is[] = { (float)w, (float)h, (float)-x, (float)-y, wide, (float)hue }; memcpy(f, is, sizeof is); got = w * h * 4; } } }
  if ((*e)->ExceptionCheck(e)) (*e)->ExceptionClear(e); (*e)->PopLocalFrame(e, NULL); return got; }
#endif
