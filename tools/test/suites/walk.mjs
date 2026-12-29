/// Two people in two browsers walk with clicks through a shared town on a bad line, over both kinds of line, and across a restart of its server.
export default { run: ['node', 'tools/net-walk.mjs'], of: ['net', 'realm', 'rtc', 'ws', 'nav', 'kit', 'tools/agent/empty', 'tools/agent/thing.mjs', 'tools/net-walk.mjs'], guess: 200, extra: true, card: true }
