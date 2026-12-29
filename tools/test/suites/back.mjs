/// Everybody is back where they were after the server of a shared world was started again, and `swarm visit` notices when not.
export default { run: ['tools/test/back.sh'], of: ['swarm', 'start_world', 'realm', 'ws', 'net', 'tools/pack-server.sh', 'tools/test/back.sh'], reads: [], guess: 60, system: ['linux', 'a server for containers is built on Linux only'], alone: true }
