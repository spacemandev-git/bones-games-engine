// Blood's own getenv finds nothing in WebAssembly; this one asks tools/node/run.mjs. It gives way to ours, for it is weak. (--wrap=getenv would do without this file, but LLD 23 crashes on it.)
// env.o, which tools/agent/test/node.test.mjs makes anew and compares (clang 23):
//   clang --target=wasm32 -O2 -ffreestanding -fno-ident -c env.c -o env.o
__attribute__((import_module("env"), import_name("bones_getenv"))) char *bones_getenv(const char *name);
char *getenv(const char *name) { return bones_getenv(name); }
