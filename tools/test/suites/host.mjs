export default { run: ['tools/test-host.sh'], of: ['engine/plat', 'engine/rhi', 'tools/test-host.sh'], reads: [], guess: 13, card: true,
  bare: ['sh', '-c', 'tools/test-host.sh files && for c in link_lines odd_numbers no_gpu no_adapter not_drawn unopened; do build/host_test $c || exit 1; done'] }
