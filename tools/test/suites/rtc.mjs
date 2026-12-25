/// A browser and a program of ours talk over WebRTC.
export default { run: ['sh', '-c', 'tools/blood build rtc_echo.main -o build/rtc_echo && exec node tools/test/rtc.mjs'], of: ['rtc', 'p256', 'rtc_echo', 'ws', 'tools/browser.mjs', 'tools/test/rtc'], reads: ['package.json'], guess: 19, card: true }
