/// The web site can be built: its page names every package, and what it is made of is there.
export default { run: ['sh', '-c', 'o=build/site-test; rm -rf $o; tools/build-site.sh $o >$o.log 2>&1; r=$?; [ $r = 0 ] || cat $o.log; rm -rf $o; exit $r'], of: ['*', 'site/'], guess: 2 }
