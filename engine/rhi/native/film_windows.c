// Films on Windows, with Media Foundation: what it reads and decodes by itself, .mp4 with H.264 and AAC on every Windows but the N editions. See film.h.
#if defined(_WIN32)
#define COBJMACROS
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <initguid.h>
#include <mfapi.h>
#include <mfidl.h>
#include <mfreadwrite.h>
#include <mferror.h>
#include <propidl.h>
#include <stdlib.h>
#include "film.h"
#pragma clang attribute push(__attribute__((minsize)), apply_to = function)
#include "film_due.h"

// Looked for when the first film opens and never linked: an N edition has none of them, and a game that names them would not even start there.
static HRESULT works = E_NOTIMPL, (WINAPI *media_type)(IMFMediaType **), (WINAPI *reader)(LPCWSTR, IMFAttributes *, IMFSourceReader **);
static BOOL CALLBACK load(PINIT_ONCE o, PVOID p, PVOID *q) {
  HMODULE a = LoadLibraryExW(L"mfplat.dll", NULL, LOAD_LIBRARY_SEARCH_SYSTEM32), b = LoadLibraryExW(L"mfreadwrite.dll", NULL, LOAD_LIBRARY_SEARCH_SYSTEM32); if (!a || !b) return TRUE;
  media_type = (void *)GetProcAddress(a, "MFCreateMediaType"); reader = (void *)GetProcAddress(b, "MFCreateSourceReaderFromURL"); HRESULT(WINAPI *start)(ULONG, DWORD) = (void *)GetProcAddress(a, "MFStartup");
  // Once for the whole game: started and shut down for each film it left some handles behind every few films.
  works = start && media_type && reader ? start(MF_VERSION, MFSTARTUP_LITE) : E_NOTIMPL; return TRUE; }
enum { PICTURES = MF_SOURCE_READER_FIRST_VIDEO_STREAM, SOUNDS = MF_SOURCE_READER_FIRST_AUDIO_STREAM };
typedef struct { Film *f; IMFSourceReader *r; int form, w, h, left, top, tall, colours, full; int rate, channels, floats; float *room; size_t cap; double late[2]; } Mf;

static UINT32 number(IMFMediaType *t, const GUID *k, UINT32 other) { UINT32 v; return SUCCEEDED(IMFMediaType_GetUINT32(t, k, &v)) ? v : other; }
// What the pictures that come now are like. Decoders hand them over with a rim, and say which part of them is the film.
static int shape(Mf *m) {
  IMFMediaType *t = NULL; if (FAILED(IMFSourceReader_GetCurrentMediaType(m->r, (DWORD)PICTURES, &t))) return 0; UINT64 size = 0; GUID sub = { 0 }; MFVideoArea a = { 0 }; UINT32 k = 0; IMFMediaType_GetUINT64(t, &MF_MT_FRAME_SIZE, &size); IMFMediaType_GetGUID(t, &MF_MT_SUBTYPE, &sub);
  m->w = (int)(size >> 32); m->h = m->tall = (int)(size & 0xffffffffu); m->left = m->top = 0; m->form = IsEqualGUID(&sub, &MFVideoFormat_P010) ? FILM_P010 : FILM_NV12;
  if (SUCCEEDED(IMFMediaType_GetBlob(t, &MF_MT_MINIMUM_DISPLAY_APERTURE, (UINT8 *)&a, sizeof a, &k)) && a.Area.cx > 0 && a.Area.cy > 0 && a.OffsetX.value >= 0 && a.OffsetY.value >= 0 && a.OffsetX.value + a.Area.cx <= m->w && a.OffsetY.value + a.Area.cy <= m->h) { m->left = a.OffsetX.value & ~1; m->top = a.OffsetY.value & ~1; m->w = a.Area.cx; m->h = a.Area.cy; }
  UINT32 c = number(t, &MF_MT_YUV_MATRIX, 0); m->colours = c == MFVideoTransferMatrix_BT709 ? FILM_709 : c == MFVideoTransferMatrix_BT601 ? FILM_601 : c == MFVideoTransferMatrix_BT2020_10 || c == MFVideoTransferMatrix_BT2020_12 ? FILM_2020 : FILM_GUESS; m->full = number(t, &MF_MT_VIDEO_NOMINAL_RANGE, 0) == MFNominalRange_0_255;
  IMFMediaType_Release(t); return m->w > 0 && m->h > 0; }
static int noise(Mf *m) { IMFMediaType *t = NULL; if (FAILED(IMFSourceReader_GetCurrentMediaType(m->r, (DWORD)SOUNDS, &t))) return 0; m->rate = (int)number(t, &MF_MT_AUDIO_SAMPLES_PER_SECOND, 0); m->channels = (int)number(t, &MF_MT_AUDIO_NUM_CHANNELS, 0); IMFMediaType_Release(t); return m->rate > 0 && m->channels > 0; }
// Asks for what a stream shall become once it is decoded.
static HRESULT want(Mf *m, int stream, const GUID *major, const GUID *sub) { IMFMediaType *t = NULL; HRESULT h = media_type(&t); if (FAILED(h)) return h; IMFMediaType_SetGUID(t, &MF_MT_MAJOR_TYPE, major); IMFMediaType_SetGUID(t, &MF_MT_SUBTYPE, sub); h = IMFSourceReader_SetCurrentMediaType(m->r, (DWORD)stream, NULL, t); IMFMediaType_Release(t); return h; }
// The next sample of a stream, or none at its end.
static int next(Mf *m, int stream, IMFSample **s, double *at) {
  for (int empty = 0; empty < 1000; empty++) { DWORD flags = 0; LONGLONG t = 0; *s = NULL; if (FAILED(IMFSourceReader_ReadSample(m->r, (DWORD)stream, 0, NULL, &flags, &t, s)) || flags & MF_SOURCE_READERF_ERROR) { if (*s) IMFSample_Release(*s); return FILM_BAD; }
    if (flags & (MF_SOURCE_READERF_CURRENTMEDIATYPECHANGED | MF_SOURCE_READERF_NATIVEMEDIATYPECHANGED)) { if (stream == PICTURES) shape(m); else noise(m); } *at = (double)t / 1e7 - m->late[stream == SOUNDS]; if (*s) return FILM_MORE; if (flags & MF_SOURCE_READERF_ENDOFSTREAM) return FILM_END; }
  return FILM_BAD; }
static int film_jump(void *d, double at) { static const GUID time = { 0 }; Mf *m = d; PROPVARIANT v; PropVariantInit(&v); v.vt = VT_I8; v.hVal.QuadPart = (LONGLONG)((at + m->late[0]) * 1e7); return SUCCEEDED(IMFSourceReader_SetCurrentPosition(m->r, &time, &v)); }
static int fetch(void *h, int64_t at, void *to, int n) { OVERLAPPED o = { 0 }; o.Offset = (DWORD)at; o.OffsetHigh = (DWORD)(at >> 32); DWORD k = 0; return ReadFile(h, to, (DWORD)n, &k, &o) && k == (DWORD)n; }
// How much later than the file means it Media Foundation says that everything of a stream comes: see film_due.h. Asked of its first sample by a reader of its own, for one that has given undecoded samples decodes no more.
static void measure(Mf *m, const WCHAR *path, int sound) {
  HANDLE h = CreateFileW(path, GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE, NULL, OPEN_EXISTING, 0, NULL); if (h == INVALID_HANDLE_VALUE) return; const double due = film_due(&(FilmFile){ fetch, h }, sound); CloseHandle(h); if (isnan(due)) return;
  Mf q = { 0 }; const int stream = sound ? SOUNDS : PICTURES; IMFSample *s = NULL; double at; if (FAILED(reader(path, NULL, &q.r))) return; IMFSourceReader_SetStreamSelection(q.r, (DWORD)MF_SOURCE_READER_ALL_STREAMS, FALSE);
  if (SUCCEEDED(IMFSourceReader_SetStreamSelection(q.r, (DWORD)stream, TRUE)) && next(&q, stream, &s, &at) == FILM_MORE) { IMFSample_Release(s); const double late = at - due; if (late > -5 && late < 5) m->late[sound] = late; } IMFSourceReader_Release(q.r); }
static void film_close(void *d) { Mf *m = d; if (m->r) IMFSourceReader_Release(m->r); free(m->room); free(m); CoUninitialize(); }
static void *film_open(Film *f, const char *file, int mute, FilmFacts *o) {
  static INIT_ONCE once = INIT_ONCE_STATIC_INIT; InitOnceExecuteOnce(&once, load, NULL, NULL); if (works == E_NOTIMPL) { film_why(f, "this Windows has no Media Foundation: an N edition plays films once its owner has added the Media Feature Pack"); return NULL; }
  WCHAR name[2048], path[4096]; if (!MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, file, -1, name, 2048)) MultiByteToWideChar(CP_ACP, 0, file, -1, name, 2048); if (!GetFullPathNameW(name, 4096, path, NULL) || GetFileAttributesW(path) == INVALID_FILE_ATTRIBUTES) { film_why(f, "it is not there"); return NULL; }
  CoInitializeEx(NULL, COINIT_MULTITHREADED); HRESULT h = works; if (FAILED(h)) { CoUninitialize(); film_why(f, "Media Foundation does not start (0x%08lx)", h); return NULL; }
  Mf *m = calloc(1, sizeof *m); if (!m) { CoUninitialize(); return NULL; } m->f = f;
  if (FAILED(h = reader(path, NULL, &m->r))) { m->r = NULL; film_why(f, h == MF_E_UNSUPPORTED_BYTESTREAM_TYPE || h == MF_E_INVALID_FILE_FORMAT ? "Windows does not know this kind of file, or it is damaged" : "Windows cannot open it (0x%08lx)", h); film_close(m); return NULL; }
  IMFSourceReader_SetStreamSelection(m->r, (DWORD)MF_SOURCE_READER_ALL_STREAMS, FALSE); IMFMediaType *t = NULL;
  if (FAILED(IMFSourceReader_GetNativeMediaType(m->r, (DWORD)PICTURES, 0, &t))) { film_why(f, "there is no film in it"); film_close(m); return NULL; }
  measure(m, path, 0); if (!mute) measure(m, path, 1);
  GUID sub = { 0 }; IMFMediaType_GetGUID(t, &MF_MT_SUBTYPE, &sub); o->turn = (int)(number(t, &MF_MT_VIDEO_ROTATION, 0) / 90) & 3; UINT64 pixel = 0; if (SUCCEEDED(IMFMediaType_GetUINT64(t, &MF_MT_PIXEL_ASPECT_RATIO, &pixel)) && (pixel & 0xffffffffu)) o->shape = (double)(pixel >> 32) / (double)(pixel & 0xffffffffu); IMFMediaType_Release(t);
  IMFSourceReader_SetStreamSelection(m->r, (DWORD)PICTURES, TRUE); h = want(m, PICTURES, &MFMediaType_Video, &MFVideoFormat_NV12); if (FAILED(h)) h = want(m, PICTURES, &MFMediaType_Video, &MFVideoFormat_P010);
  if (FAILED(h) || !shape(m)) { char c[5] = { 0 }; for (int i = 0; i < 4; i++) { int x = sub.Data1 >> (i * 8) & 255; c[i] = (char)(x > 32 && x < 127 ? x : '?'); } film_why(f, "Windows has no decoder for its pictures (%s)", c); film_close(m); return NULL; }
  if (!mute && SUCCEEDED(IMFSourceReader_SetStreamSelection(m->r, (DWORD)SOUNDS, TRUE))) { m->floats = SUCCEEDED(want(m, SOUNDS, &MFMediaType_Audio, &MFAudioFormat_Float)); o->sound = (m->floats || SUCCEEDED(want(m, SOUNDS, &MFMediaType_Audio, &MFAudioFormat_PCM))) && noise(m); if (!o->sound) IMFSourceReader_SetStreamSelection(m->r, (DWORD)SOUNDS, FALSE); }
  PROPVARIANT v; PropVariantInit(&v); if (SUCCEEDED(IMFSourceReader_GetPresentationAttribute(m->r, (DWORD)MF_SOURCE_READER_MEDIASOURCE, &MF_PD_DURATION, &v)) && v.vt == VT_UI8) o->length = (double)v.uhVal.QuadPart / 1e7;
  o->w = m->w; o->h = m->h; return m; }

// The headers only declare it; its library is not linked.
static const IID plane = { 0x7dc9d5f9, 0x9ed9, 0x44ec, { 0x9b, 0xbf, 0x06, 0x00, 0xbb, 0x58, 0x9f, 0xbb } };
static int film_next_picture(void *d) {
  Mf *m = d; IMFSample *s; double at; int r = next(m, PICTURES, &s, &at); if (r != FILM_MORE) return r; IMFMediaBuffer *b = NULL; IMF2DBuffer *q = NULL; BYTE *p = NULL; LONG pitch = 0; DWORD n = 0; r = FILM_BAD;
  if (SUCCEEDED(IMFSample_GetBufferByIndex(s, 0, &b))) {
    const int deep = m->form == FILM_P010, two = SUCCEEDED(IMFMediaBuffer_QueryInterface(b, &plane, (void **)&q)) && SUCCEEDED(IMF2DBuffer_Lock2D(q, &p, &pitch));
    if (!two && SUCCEEDED(IMFMediaBuffer_Lock(b, &p, NULL, &n))) pitch = (LONG)(n / (DWORD)(m->tall + m->tall / 2));
    if (p && pitch >= (LONG)((m->left + m->w) << deep)) { const BYTE *uv = p + (ptrdiff_t)pitch * m->tall; FilmPicture f = { .at = at, .w = m->w, .h = m->h, .form = m->form, .colours = m->colours, .full = m->full, .plane = { p + (ptrdiff_t)pitch * m->top + (m->left << deep), uv + (ptrdiff_t)pitch * (m->top / 2) + (m->left << deep) }, .pitch = { (int)pitch, (int)pitch } }; film_picture(m->f, &f); r = FILM_MORE; }
    if (two) IMF2DBuffer_Unlock2D(q); else if (p) IMFMediaBuffer_Unlock(b); if (q) IMF2DBuffer_Release(q); IMFMediaBuffer_Release(b); }
  IMFSample_Release(s); return r; }
static int film_next_sound(void *d) {
  Mf *m = d; IMFSample *s; double at; int r = next(m, SOUNDS, &s, &at); if (r != FILM_MORE) return r; IMFMediaBuffer *b = NULL; BYTE *p; DWORD n; r = FILM_BAD;
  if (SUCCEEDED(IMFSample_ConvertToContiguousBuffer(s, &b))) { if (SUCCEEDED(IMFMediaBuffer_Lock(b, &p, NULL, &n))) { r = FILM_MORE; if (m->floats) film_sound(m->f, at, (const float *)p, (int)(n / 4) / m->channels, m->rate, m->channels); else { size_t k = n / 2; if (m->cap < k) { free(m->room); m->room = malloc(k * 4); m->cap = m->room ? k : 0; } if (m->cap >= k) { for (size_t i = 0; i < k; i++) m->room[i] = (float)((const INT16 *)p)[i] / 32768; film_sound(m->f, at, m->room, (int)k / m->channels, m->rate, m->channels); } }
      IMFMediaBuffer_Unlock(b); } IMFMediaBuffer_Release(b); }
  IMFSample_Release(s); return r; }
const FilmWay film_windows = { "Media Foundation", film_open, film_next_picture, film_next_sound, film_jump, film_close };
#pragma clang attribute pop
#endif
