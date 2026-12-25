### Faster
- Browser games are 3 to 4 % smaller, and 2 % over the line: the build writes addresses no longer than they have to be, and takes the comments out of shaders, your own too. Lines and columns in messages stay. A comment that your code looks for, as in `wgsl.replace("// my glow", …)`, stays; `BONES_COMMENTS=1 tools/build-web.sh GAME` keeps all of them.
