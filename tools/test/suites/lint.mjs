/// Lint exits with 1 for advice too. A finding is an error when it says so; the rest is counted.
function judge(j, text) {
  const s = text.split('\n').filter(l => /: (error|warning|advice) lint\[/.test(l) && !/blood\/(cache\/)?v1\/pkgs/.test(l)), bad = s.filter(l => /: error lint\[/.test(l)); j.note = `${s.length} lint findings`
  return bad.length ? bad.slice(0, 10).join('\n') : j.code > 1 || j.code && !s.length ? text.trim().split('\n').slice(-12).map(l => l.slice(0, 300)).join('\n') || `it ended with exit code ${j.code} and said nothing` : ''
}
export default { run: ['tools/blood', 'lint'], of: ['*'], db: 'check', reads: ['*.blood', '*blood-lint.json'], guess: 8, judge }
