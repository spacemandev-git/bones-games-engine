/// The packed server of a shared world in plain containers. Only by name: it wants docker or podman, and their images from the net.
export default { run: ['tools/test/box.sh'], of: ['start_world', 'realm', 'tools/realm-data', 'tools/pack-server.sh', 'tools/test/box.sh'], reads: [], guess: 60, system: ['linux', 'a server for containers is built on Linux only'], extra: true }
