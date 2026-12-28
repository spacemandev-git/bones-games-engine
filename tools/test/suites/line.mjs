/// A browser's direct line to a world server.
export default { run: ['sh', '-c', 'tools/net_line/build.sh && exec node tools/test/line.mjs'], of: ['net_line', 'realm', 'rtc', 'ws', 'net', 'tools/net_line/', 'tools/browser.mjs', 'tools/test/line.mjs'], reads: ['package.json'], guess: 60 }
