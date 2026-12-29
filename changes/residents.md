### Changed
- `residents`: what one visitor said, and what a thinker noted in a talk with them, is in no note about a talk with another. Only the number (`Who.id`) counts, never a name. Shall they pass on what they hear, as before? Set `village.gossip = true`. Saves load as they are; whose words an old note holds is known only for what visitors said themselves, so an old note of a thinker is kept out of talks until a newer one replaces it.
- `residents`: what somebody did is remembered under their number, `event:robbed:17` in place of `event:robbed:Bob`, and reads `robbed (Bob): words`. Two with one name no longer replace each other.

### Security
- `residents`: a visitor whose name was a part of what another had said got that note put before the thinker: "Hanna" what "Hannah" said, and an account called `said` everybody's words. Do you run a server with `--thinker`? Update.
