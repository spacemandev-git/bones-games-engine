#!/bin/sh
# tools/build-player.sh [OUT]: builds the small free player that Linux games with a video carry, from pinned sources, as one static library:
#   dav1d (BSD-2-Clause, VideoLAN) for the pictures, AV1 with 8 bits a colour; the decoder of Opus (BSD-3-Clause, Xiph.Org) for the sound.
#   OUT, engine/rhi/third_party/player/linux otherwise, gets include/, lib/libbones_player.a and LICENCES.txt. tools/fetch-native.sh calls this on Linux; engine/rhi/native/webm.c uses it.
#   Needs curl, xz, ar and a C compiler ($CC), and make for NASM, which dav1d's x86 code is written for: it is built here too, used and thrown away.
#   For the machine that $CC builds for: x86-64-v3 or ARMv8.2, like every game. It takes about 20 seconds.
# Left out because no game of ours needs it: 10 and 12 bits, encoders, AVX-512 (170 kB, and no quicker where we measured), and what only processors before AVX2 would use.
# Film grain stays, for 10 kB packed: without it such films would look other than in browsers.
set -eu
cd "$(dirname "$0")/.."; out=${1:-engine/rhi/third_party/player/linux}; case "$out" in /*) ;; *) out=$PWD/$out ;; esac
cc=${CC:-$(command -v cc || command -v gcc || command -v clang || true)}; [ -n "$cc" ] || { echo "missing: a C compiler" >&2; exit 1; }
case "$($cc -dumpmachine)" in x86_64*linux*) m=x86_64; cpu="-mavx2 -mfma -mbmi -mbmi2 -mlzcnt -mmovbe -mf16c -mpopcnt" ;;
  aarch64*linux*) m=aarch64; cpu=-march=armv8.2-a ;; *) echo "the player is for 64-bit Linux, not for $($cc -dumpmachine)" >&2; exit 1 ;; esac
for p in curl xz ar nm $([ $m = aarch64 ] || echo make); do command -v "$p" >/dev/null || { echo "missing: $p" >&2; exit 1; }; done
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT; jobs=$(nproc 2>/dev/null || echo 4)
sum() { if command -v sha256sum >/dev/null; then sha256sum -c - >/dev/null; else shasum -a 256 -c - >/dev/null; fi; }
d=1.6.0; o=1.6.1; n=3.02
# Each from its own site, or, when that does not answer, from somewhere that keeps the same file.
while read -r h k urls; do
  [ "$k" != nasm ] || [ $m = x86_64 ] || continue; mkdir "$tmp/$k"; ok=
  for u in $urls; do if curl -fsSL --connect-timeout 15 "$u" -o "$tmp/$k.tar" && echo "$h  $tmp/$k.tar" | sum 2>/dev/null; then ok=1; break; fi; echo "not from $u" >&2; done
  [ -n "$ok" ] || { echo "$k could not be fetched with its checksum; run tools/build-player.sh again later" >&2; exit 1; }; tar xf "$tmp/$k.tar" -C "$tmp/$k" --strip-components=1
done <<LIST
bf6e056c1260cd0de03bacc41a49c738809750c7c3544ec2629070dc512562b7 dav1d https://downloads.videolan.org/pub/videolan/dav1d/$d/dav1d-$d.tar.xz https://ftp.osuosl.org/pub/videolan/dav1d/$d/dav1d-$d.tar.xz
6ffcb593207be92584df15b32466ed64bbec99109f007c82205f0194572411a1 opus https://downloads.xiph.org/releases/opus/opus-$o.tar.gz https://ftp.osuosl.org/pub/xiph/releases/opus/opus-$o.tar.gz
87336eba53b4acfe917424ab5d500d2b0054d9f5148d35c2273ccf2cfb712f0d nasm https://www.nasm.us/pub/nasm/releasebuilds/$n/nasm-$n.tar.xz https://snapshot.debian.org/archive/debian/20261227T000000Z/pool/main/n/nasm/nasm_$n.orig.tar.xz
LIST
if [ $m = x86_64 ]; then
  (cd "$tmp/nasm" && env -u CFLAGS CC="${HOSTCC:-$cc}" ./configure && make -j "$jobs" nasm) > "$tmp/nasm.log" 2>&1 & # beside all that is written in C
fi
mkdir "$tmp/o"; : > "$tmp/jobs"; : > "$tmp/late"; flags="$cpu -Os -DNDEBUG -D_GNU_SOURCE -fPIC -fvisibility=hidden -fomit-frame-pointer -ffunction-sections -fdata-sections -w"
job() { echo "$*" >> "$tmp/jobs"; }

# ---- dav1d, with what its meson.build would find out on Linux. Its own switch leaves out what the processors we ask for never use; one line more does so for AVX-512.
cd "$tmp/dav1d"
sed -i '/^    flags |= dav1d_get_default_cpu_flags();/a #if ARCH_X86\n    flags \&= ~DAV1D_X86_CPU_FLAG_AVX512ICL;\n#endif' src/cpu.h; grep -q '~DAV1D_X86_CPU_FLAG_AVX512ICL' src/cpu.h
# Of the transforms it names those for SSSE3 first and overwrites every one with that for AVX2. GCC drops the first, Clang at -Os keeps 156 of them, whose files we do not build: so they go here. `all_simd` stays.
sed -i -e '/^ *assign_itx_fn(.*wht_wht.*, sse2);$/d' -e '/CPU_FLAG_SSSE3)) return;/,/CPU_FLAG_SSE41)) return;/{/^ *assign_itx[0-9]*_fn *(.*, ssse3);$/d;}' src/x86/itx.h
! grep -q '^ *assign_itx.*, sss*e[23]);' src/x86/itx.h || { echo "dav1d names its transforms for old processors otherwise than expected" >&2; exit 1; }
{ for x in CONFIG_8BPC HAVE_ASM TRIM_DSP_FUNCTIONS HAVE_CLOCK_GETTIME HAVE_SIGACTION HAVE_POSIX_MEMALIGN HAVE_MEMALIGN HAVE_ALIGNED_ALLOC HAVE_SYS_TYPES_H HAVE_UNISTD_H HAVE_C11_GENERIC HAVE_GETAUXVAL; do echo "#define $x 1"; done
  for x in CONFIG_16BPC CONFIG_ASM_DEBUG CONFIG_LOG HAVE_DLSYM HAVE_IO_H HAVE_PTHREAD_NP_H HAVE_ELF_AUX_INFO HAVE_PTHREAD_GETAFFINITY_NP HAVE_PTHREAD_SETAFFINITY_NP HAVE_PTHREAD_SETNAME_NP HAVE_PTHREAD_SET_NAME_NP ENDIANNESS_BIG \
    ARCH_ARM ARCH_X86_32 ARCH_PPC64LE ARCH_RISCV ARCH_RV32 ARCH_RV64 ARCH_LOONGARCH ARCH_LOONGARCH32 ARCH_LOONGARCH64 HAVE_AS_FUNC HAVE_SVE HAVE_SVE2 HAVE_AS_ARCHEXT_SVE_DIRECTIVE HAVE_AS_ARCHEXT_SVE2_DIRECTIVE; do echo "#define $x 0"; done
  if [ $m = x86_64 ]; then echo "#define ARCH_X86 1
#define ARCH_X86_64 1
#define ARCH_AARCH64 0"; else
    # Clang before 17 takes .arch only with an extension behind it. The newest instructions are used where a processor has them.
    echo "#define ARCH_X86 0
#define ARCH_X86_64 0
#define ARCH_AARCH64 1
#define HAVE_AS_ARCH_DIRECTIVE 1
#define AS_ARCH_LEVEL armv8.6-a+crc
#define HAVE_DOTPROD 1
#define HAVE_I8MM 1
#define HAVE_AS_ARCHEXT_DOTPROD_DIRECTIVE 1
#define HAVE_AS_ARCHEXT_I8MM_DIRECTIVE 1"; fi; } > config.h
echo "#define DAV1D_VERSION \"$d\"" > vcs_version.h
printf '%%define %s\n' 'private_prefix dav1d' 'ARCH_X86_64 1' 'ARCH_X86_32 0' 'PIC 1' 'STACK_ALIGNMENT 16' 'FORCE_VEX_ENCODING 1' > config.asm
f="cd $tmp/dav1d && $cc -std=c11 $flags -ffast-math -I. -Iinclude/dav1d -Iinclude"; [ $m = x86_64 ] && a=x86 || a=arm
for c in cdf cpu ctx data decode dequant_tables getbits intra_edge itx_1d lf_mask lib log mem msac obu pal picture qm ref refmvs scan tables thread_task warpmv wedge $a/cpu; do job "$f -c src/$c.c -o $tmp/o/d_$(echo $c | tr / _).o"; done
for c in cdef_apply cdef fg_apply filmgrain ipred_prepare ipred itx lf_apply loopfilter looprestoration lr_apply mc recon; do job "$f -DBITDEPTH=8 -c src/${c}_tmpl.c -o $tmp/o/d_${c}_8.o"; done
if [ $m = x86_64 ]; then for c in cpuid lf_mask msac pal refmvs mc_sse $(for k in itx cdef filmgrain ipred loopfilter looprestoration mc; do echo ${k}_avx2; done); do echo "cd $tmp/dav1d && $tmp/nasm/nasm -f elf64 -I./ -Isrc/ src/x86/$c.asm -o $tmp/o/a_$c.o" >> "$tmp/late"; done
else for c in itx lf_mask looprestoration_common msac refmvs cdef filmgrain ipred loopfilter looprestoration mc mc_dotprod; do job "$f -c src/arm/64/$c.S -o $tmp/o/a_$c.o"; done; fi

# ---- Opus: every file of its lists; the linker leaves out the encoder, which nothing calls.
cd "$tmp/opus"
f="cd $tmp/opus && $cc -std=gnu11 $flags -DOPUS_BUILD -DVAR_ARRAYS -DHAVE_LRINT -DHAVE_LRINTF -DFLOAT_APPROX -DDISABLE_DEBUG_FLOAT -DENABLE_HARDENING -DPACKAGE_VERSION='\"$o\"' -Iinclude -Icelt -Isilk -Isilk/float -I."
for c in $(sed -n '/^\(CELT\|SILK\|OPUS\)_SOURCES\(_FLOAT\)\{0,1\} *=/,/[^\\]$/p' celt_sources.mk silk_sources.mk opus_sources.mk | grep -o '[a-zA-Z0-9_/]*\.c'); do job "$f -c $c -o $tmp/o/o_$(echo "${c%.c}" | tr / _).o"; done
# Each line is a command of its own.
run() { tr '\n' '\0' < "$1" | xargs -0 -r -P "$jobs" -n 1 sh -c 'eval "$0" || exit 255' > "$tmp/log" 2>&1 || { tail -20 "$tmp/log" >&2; echo "the player could not be built" >&2; exit 1; }; }
run "$tmp/jobs"; wait; [ $m != x86_64 ] || [ -x "$tmp/nasm/nasm" ] || { tail -20 "$tmp/nasm.log" >&2; echo "NASM could not be built" >&2; exit 1; }; run "$tmp/late"

cd "$tmp"; mkdir -p new/include/dav1d new/lib; ar rcs new/lib/libbones_player.a o/*.o
# Nothing may be missing in it, or games would not link.
nm new/lib/libbones_player.a 2>/dev/null | awk 'NF < 2 { next } $(NF - 1) == "U" { want[$NF] } $(NF - 1) ~ /^[A-TV-Z]$/ { has[$NF] } END { for (n in want) if (!(n in has) && n ~ /^(dav1d_|opus_|silk_|celt_|clt_|ec_)/) { print n; r = 1 } if (!("dav1d_open" in has && "opus_multistream_decode_float" in has)) r = 1; exit r }' > missing || { echo "the player lacks" $(head -3 missing) "and perhaps more" >&2; exit 1; }
cp dav1d/include/dav1d/*.h new/include/dav1d/; rm -f new/include/dav1d/meson.build; cp opus/include/opus.h opus/include/opus_multistream.h opus/include/opus_defines.h opus/include/opus_types.h new/include/
{ echo "dav1d $d"; echo; cat dav1d/COPYING; echo; echo "Opus $o"; echo; cat opus/COPYING; } > new/LICENCES.txt
rm -rf "$out"; mkdir -p "$(dirname "$out")"; cp -R new "$out"; echo "the player for films (dav1d $d, Opus $o) ready in ${out#"$OLDPWD"/}"
