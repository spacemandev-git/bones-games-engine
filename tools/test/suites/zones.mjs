/// One world in five processes: players cross its borders, first in peace, then while one zone after the other is killed. It measures time, so nothing runs beside it.
export default { run: ['sh', '-c', 'tools/test/zones.sh walk 48 25 && tools/test/zones.sh kill 48 45'], of: ['zones_demo', 'zones_walkers', 'realm', 'ws', 'net', 'tools/test/zones.sh'], reads: [], guess: 95, alone: true }
