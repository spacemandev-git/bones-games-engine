"""fade.py PERCENT MS COUNT PORTS WAY PID: lines that are dead now and then, for MS each time and PERCENT of all time, both ways at once. Started by line.sh in its own network."""
import heapq, random, subprocess, sys, time
percent, ms, count, ports, way, far = float(sys.argv[1]), float(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5], sys.argv[6]
near = subprocess.Popen(['tc', '-force', '-batch', '-'], stdin=subprocess.PIPE, text=True, bufsize=1); there = subprocess.Popen(['nsenter', '-t', far, '-n', 'tc', '-force', '-batch', '-'], stdin=subprocess.PIPE, text=True, bufsize=1)
lines = [(k * 256 + i, k * 256 + i + 4096) for k in range(1, 5) for i in range(1, count + 1)] + [(i + 1, i + 256) for i in range(ports)]
def turn(line, dead):
    for p, dev in ((near, 'va'), (there, 'vb')): p.stdin.write(f'qdisc change dev {dev} parent 1:{line[0]:x} handle {line[1]:x}: netem limit 10000 {way} loss {100 if dead else 0}% rate 100mbit\n')
rest = ms * (100 - percent) / percent / 1000; draw = random.Random(7); t0 = time.monotonic(); n = late = 0
due = [(t0 + draw.expovariate(1 / rest), k, True) for k in range(len(lines))]; heapq.heapify(due)
while True:
    at, k, dead = heapq.heappop(due); now = time.monotonic()
    if at > now: time.sleep(at - now)
    turn(lines[k], dead); n += 1; late = max(late, time.monotonic() - at)
    if n % 500 == 0: print(f'{n} turns, worst {late * 1000:.1f} ms late', file=sys.stderr, flush=True)
    heapq.heappush(due, (at + (ms / 1000 if dead else draw.expovariate(1 / rest)), k, not dead))
