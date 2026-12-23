# Security

**Please report a security problem privately, not in an issue.** Use **Report a vulnerability** on the repository's
[Security tab](https://github.com/spacemandev-git/bones-games-engine/security). Only the maintainers can read it there.

Say what an attacker can do, how to repeat it, and which commit you tried. There is no promised reply time and no reward.
Fixes go into `main`; there are no older versions that get their own.

## What counts

- A tool (`tools/bones`, its MCP server, the scripts in `tools/`) reads or writes outside the checkout, or runs a command, because of a name, a path or a script it was given.
- Something that listens accepts more than it should: the control socket of a running game, the web servers for tests, the relay.
- A file or packet from a stranger (a model, a picture, a level, a save, a network message) does more than fail to load.

## What does not

- **Games are programs.** A game that you build and run has your rights, natively. Read the code of a game you did not write, or that an agent wrote, before you run it.
- **The relay** ([tools/relay](tools/relay)) passes packets on. They are signed, not encrypted: whoever runs it can read them. It is as public as you make it.
- Cheating in a multiplayer game by changing one's own copy.
