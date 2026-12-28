// What only Android asks of a game: the way in, its log, its settings, and the files inside its package. Empty everywhere else.
// SDL's own activity opens the window and starts `SDL_main` on a thread; no Java of ours is needed. docs/PHONES_ANDROID.md tells the whole way.
#if defined(__ANDROID__)
#include "bones_plat.h"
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
static void *tell(void *from) { FILE *f = fdopen((int)(intptr_t)from, "r"); char l[1000]; while (f && fgets(l, sizeof l, f)) { size_t n = strlen(l); if (n && l[n - 1] == '\n') l[n - 1] = 0; __android_log_write(ANDROID_LOG_INFO, "bones", l); } return NULL; }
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

int main(int argc, char **argv); // the game's own
__attribute__((visibility("default"))) int SDL_main(int argc, char **argv) { log_on(); settings_in(); int r = main(argc, argv); fflush(NULL); return r; }

// Files of the game lie inside its package, where neither stat nor fopen looks. Full paths, such as fonts of the system, are files like any other.
int bones_asset_stat(const char *f, struct stat *st) {
  if (*f == '/') return stat(f, st);
  SDL_PathInfo i; memset(st, 0, sizeof *st); if (!SDL_GetPathInfo(f, &i) || i.type == SDL_PATHTYPE_NONE) return -1;
  st->st_mode = i.type == SDL_PATHTYPE_DIRECTORY ? S_IFDIR : S_IFREG; st->st_size = (off_t)i.size; return 0; }
#endif
