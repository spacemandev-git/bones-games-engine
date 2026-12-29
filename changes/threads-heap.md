### Faster
- In browsers and in tools that run in Node, jobs on several threads that make and drop many small lists no longer wait for each other's memory: `sculpt look` with maps of 1024 on eight threads takes 22 s in place of 45 to 57. Games of ours are as fast as before; the file with threads is 1 kB larger, and each helper keeps at most half a megabyte.
