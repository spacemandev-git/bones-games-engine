// Makes films to try with, on Windows: film_make OUT W H PICTURES_A_SECOND SECONDS SOUND(0|1) MBITS. The bar of film_look.c on top, colours that wander and grain below, and a beep every second.
#define COBJMACROS
#include <initguid.h>
#include <windows.h>
#include <mfapi.h>
#include <mfidl.h>
#include <mfreadwrite.h>
#include <mferror.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#pragma comment(lib, "mfplat")
#pragma comment(lib, "mfreadwrite")
#pragma comment(lib, "mfuuid")
#pragma comment(lib, "ole32")
#define DO(x) do { HRESULT h_ = (x); if (FAILED(h_)) { fprintf(stderr, "line %d: %s 0x%08lx\n", __LINE__, #x, h_); return 1; } } while (0)
static IMFSinkWriter *w; static int hand(DWORD to, const void *p, DWORD n, LONGLONG at, LONGLONG for_) { IMFMediaBuffer *b; IMFSample *s; BYTE *q; DO(MFCreateMemoryBuffer(n, &b)); DO(IMFMediaBuffer_Lock(b, &q, 0, 0)); memcpy(q, p, n); IMFMediaBuffer_Unlock(b); IMFMediaBuffer_SetCurrentLength(b, n); DO(MFCreateSample(&s)); IMFSample_AddBuffer(s, b); IMFSample_SetSampleTime(s, at); IMFSample_SetSampleDuration(s, for_); DO(IMFSinkWriter_WriteSample(w, to, s)); IMFSample_Release(s); IMFMediaBuffer_Release(b); return 0; }
int main(int n, char **v) {
  if (n < 8) return 2; const int W = atoi(v[2]), H = atoi(v[3]), fps = atoi(v[4]), sound = atoi(v[6]); const double secs = atof(v[5]); WCHAR out[1024]; MultiByteToWideChar(CP_UTF8, 0, v[1], -1, out, 1024); DO(CoInitializeEx(0, COINIT_MULTITHREADED)); DO(MFStartup(MF_VERSION, 0));
  IMFAttributes *a; MFCreateAttributes(&a, 1); IMFAttributes_SetUINT32(a, &MF_READWRITE_ENABLE_HARDWARE_TRANSFORMS, 0); DO(MFCreateSinkWriterFromURL(out, 0, a, &w)); IMFMediaType *t; DWORD V, A = 0;
  for (int in = 0; in < 2; in++) { MFCreateMediaType(&t); IMFMediaType_SetGUID(t, &MF_MT_MAJOR_TYPE, &MFMediaType_Video); IMFMediaType_SetGUID(t, &MF_MT_SUBTYPE, in ? &MFVideoFormat_NV12 : &MFVideoFormat_H264); IMFMediaType_SetUINT32(t, &MF_MT_AVG_BITRATE, (UINT32)(atof(v[7]) * 1e6)); IMFMediaType_SetUINT32(t, &MF_MT_INTERLACE_MODE, MFVideoInterlace_Progressive); IMFMediaType_SetUINT32(t, &MF_MT_DEFAULT_STRIDE, (UINT32)W);
    IMFMediaType_SetUINT64(t, &MF_MT_FRAME_SIZE, (UINT64)W << 32 | (UINT32)H); IMFMediaType_SetUINT64(t, &MF_MT_FRAME_RATE, (UINT64)fps << 32 | 1); IMFMediaType_SetUINT64(t, &MF_MT_PIXEL_ASPECT_RATIO, 1ull << 32 | 1); if (in) DO(IMFSinkWriter_SetInputMediaType(w, V, t, 0)); else DO(IMFSinkWriter_AddStream(w, t, &V)); IMFMediaType_Release(t); }
  if (sound) for (int in = 0; in < 2; in++) { MFCreateMediaType(&t); IMFMediaType_SetGUID(t, &MF_MT_MAJOR_TYPE, &MFMediaType_Audio); IMFMediaType_SetGUID(t, &MF_MT_SUBTYPE, in ? &MFAudioFormat_PCM : &MFAudioFormat_AAC); IMFMediaType_SetUINT32(t, &MF_MT_AUDIO_BITS_PER_SAMPLE, 16); IMFMediaType_SetUINT32(t, &MF_MT_AUDIO_SAMPLES_PER_SECOND, 44100); IMFMediaType_SetUINT32(t, &MF_MT_AUDIO_NUM_CHANNELS, 2);
    if (in) { IMFMediaType_SetUINT32(t, &MF_MT_AUDIO_BLOCK_ALIGNMENT, 4); IMFMediaType_SetUINT32(t, &MF_MT_AUDIO_AVG_BYTES_PER_SECOND, 176400); DO(IMFSinkWriter_SetInputMediaType(w, A, t, 0)); } else { IMFMediaType_SetUINT32(t, &MF_MT_AUDIO_AVG_BYTES_PER_SECOND, 16000); DO(IMFSinkWriter_AddStream(w, t, &A)); } IMFMediaType_Release(t); }
  DO(IMFSinkWriter_BeginWriting(w)); BYTE *p = malloc((size_t)W * H * 3 / 2); short pcm[4410 * 2]; unsigned seed = 7; int tenth = 0;
  for (int i = 0; i < fps * secs; i++) {
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { seed = seed * 1664525 + 1013904223; p[y * W + x] = (BYTE)(60 + (x + y + i * 6) % 128 + (y > H / 2 ? seed >> 28 : 0)); }
    for (int y = 0; y < H / 2; y++) for (int x = 0; x < W / 2; x++) { p[W * H + y * W + x * 2] = (BYTE)(90 + 70 * x * 2 / W); p[W * H + y * W + x * 2 + 1] = (BYTE)(160 - 70 * y * 2 / H); }
    const int bar = (int)(i * 60. / fps + .5); if (W >= 640 && H >= 80) for (int y = 30; y < 70; y++) for (int k = 0; k < 14; k++) { memset(p + y * W + 40 + k * 40, 16, 40); if (bar >> (13 - k) & 1) memset(p + y * W + 40 + k * 40, 235, 35); }
    if (hand(V, p, (DWORD)(W * H * 3 / 2), i * 10000000ll / fps, 10000000 / fps)) return 1;
    for (; sound && tenth <= (i + 1) * 10. / fps && tenth < secs * 10; tenth++) { for (int k = 0; k < 4410; k++) pcm[k * 2] = pcm[k * 2 + 1] = (short)(tenth % 10 == 0 && k < 2205 ? 16000 * sin(k * 6.283185 * 880 / 44100) : 0); if (hand(A, pcm, sizeof pcm, tenth * 1000000ll, 1000000)) return 1; } }
  DO(IMFSinkWriter_Finalize(w)); IMFSinkWriter_Release(w); MFShutdown(); return 0; }
