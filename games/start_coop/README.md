# Owlets

A game for two over the network, and the start for your own: hold a blanket between you, catch the owlets that jump from the tree, fill the nest. Alone, a bot
holds the other end. `tools/bones new NAME --kind coop` copies it. The rules are in `rules.blood`, the garden in `assets/garden.scene`.

**Play.** WASD or the left stick to walk, Space or A to dash; a thumb on the left half and the button on touch screens.

## Playing together

"Play together" in the title opens a room or joins one: the host reads out the code that stands on the screen, the friend types it, or taps it on a phone (`Ui.code_field`). It reaches everybody in the same home network,
and with `BONES_RELAY=ws://address` everybody anywhere. Browsers have the item only with a relay (`?BONES_RELAY=…`). The page is `Game.door`.

Without the menu, for scripts and links:

| Where | One hosts | The other joins |
| --- | --- | --- |
| Two windows on this machine | `tools/net-two.sh start_coop` | opens both |
| Two machines at home | `BONES_NET=lan-host build/start_coop` | `BONES_NET=lan-join BONES_ROOM=code build/start_coop` |
| Anywhere, also in browsers | the same with `BONES_NET=host BONES_RELAY=ws://address` | `BONES_NET=join BONES_RELAY=ws://address BONES_ROOM=code` |

The host's room code stands on the screen while it waits, and in the log. In a browser the settings go into the address: `?BONES_NET=join&BONES_ROOM=code&BONES_RELAY=…`.
How to run a relay: [`engine/net`](../../engine/net/README.md).

- The host begins the match and "Restart" begins it again for both; "Quit" leaves it. Whoever leaves is replaced by a bot, and may come back within a minute.
  When the host leaves, the other one takes over.
- The room holds two. A third person reads that it is full and plays with a bot.
- Everyone needs the same version of the game: raise `version` in `room` whenever the rules change.
