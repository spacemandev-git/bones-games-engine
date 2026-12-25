#!/bin/sh
# Installs the Bones skill (skills/bones) for AI coding agents. Uses no network.
set -eu
usage() { cat <<'T'
tools/install-skill.sh [--agent NAME]... [--project DIR] [--copy] [--uninstall]

Links the Bones skill into the skills folder of your agent. Without options: Claude Code, for you, in all projects.

  --agent NAME    claude (default), codex, opencode, copilot, gemini, or agents for the shared .agents/skills folder. Repeat for several
  --project DIR   install into that project instead of your home folder
  --copy          copy instead of linking; run again after updating the engine
  --uninstall     remove what this script installed, and nothing else
  -y, --yes       replace a skill called bones that this script did not install, after moving it aside
  -h, --help      this text

A link follows updates of this checkout. Running it twice changes nothing.
T
}
here=$(cd "$(dirname "$0")/.." && pwd -P); src=$here/skills/bones; mark=.installed-by-bones
agents=; project=; copy=; remove=; yes=
die() { echo "install-skill: $*" >&2; exit 1; }
while [ $# -gt 0 ]; do case $1 in
  --agent) [ $# -gt 1 ] || die "--agent needs a name"; agents="$agents $2"; shift 2 ;;
  --project) [ $# -gt 1 ] || die "--project needs a folder"; project=$2; shift 2 ;;
  --copy) copy=1; shift ;;
  --uninstall) remove=1; shift ;;
  -y | --yes) yes=1; shift ;;
  -h | --help) usage; exit 0 ;;
  *) die "unknown option $1; see --help" ;;
esac; done
[ -f "$src/SKILL.md" ] || die "there is no skill in $src"
[ -n "$agents" ] || agents=claude
if [ -n "$project" ]; then [ -d "$project" ] || die "there is no folder $project"; base=$(cd "$project" && pwd -P); else base=${HOME:?HOME is not set}; fi

# The folders each agent documents. Codex, Gemini CLI and Copilot all read .agents/skills.
folder() { case $1 in
  claude) echo .claude/skills ;;
  codex | agents) echo .agents/skills ;;
  opencode) [ -n "$project" ] && echo .opencode/skills || echo .config/opencode/skills ;;
  copilot) [ -n "$project" ] && echo .github/skills || echo .copilot/skills ;;
  gemini) echo .gemini/skills ;;
  *) return 1 ;;
esac; }
# Ours: a link into this or another checkout's skills/bones, or a copy that carries the mark.
ours() { if [ -L "$1" ]; then case $(readlink "$1") in */skills/bones) return 0 ;; esac; return 1; fi; [ -f "$1/$mark" ]; }
there() { [ -e "$1" ] || [ -L "$1" ]; }
agree() {
  [ -n "$yes" ] && return 0
  [ -t 0 ] || die "$1 exists and was not installed by this script; nothing was changed. Use --yes to move it aside"
  printf '%s exists and was not installed by this script. Move it aside and install? [y/N] ' "$1"; read -r a; case $a in y | Y | yes) ;; *) die "nothing was changed" ;; esac
}

for a in $agents; do folder "$a" >/dev/null || die "unknown agent $a; known: claude codex opencode copilot gemini agents"; done
done_=
for a in $agents; do
  dir=$base/$(folder "$a"); to=$dir/bones
  case " $done_ " in *" $to "*) continue ;; esac; done_="$done_ $to"
  if [ -n "$remove" ]; then
    if ! there "$to"; then echo "$a: not installed ($to)"
    elif ours "$to"; then if [ -L "$to" ]; then rm "$to"; else rm -r "$to"; fi; echo "$a: removed $to"
    else echo "$a: left alone, not installed by this script: $to"; fi
    continue
  fi
  if there "$to" && ! ours "$to"; then
    agree "$to"; keep=$(dirname "$dir")/skill-bones.before; old=$keep; n=1; while there "$old"; do n=$((n + 1)); old=$keep-$n; done
    mv "$to" "$old"; echo "$a: moved the old one to $old"
  fi
  mkdir -p "$dir"
  if [ -n "$copy" ]; then
    new=$dir/.bones-new.$$; rm -rf "$new"; cp -R "$src" "$new"
    # A copy in a project may be committed, so it does not say where this checkout is.
    if [ -n "$project" ]; then : > "$new/$mark"; else echo "$here" > "$new/$mark"; fi
    if [ -L "$to" ]; then rm "$to"; elif there "$to"; then rm -r "$to"; fi
    mv "$new" "$to"; echo "$a: copied to $to"
  elif [ -L "$to" ] && [ "$(cd "$to" 2>/dev/null && pwd -P)" = "$src" ]; then echo "$a: already installed ($to)"
  else
    if [ -L "$to" ]; then rm "$to"; elif there "$to"; then rm -r "$to"; fi
    ln -s "$src" "$to"; echo "$a: linked $to"
    [ -z "$project" ] || echo "   the link holds the path of your checkout: do not commit it, or use --copy"
  fi
done
[ -n "$remove" ] || echo "Start a new session and ask for a game, or call the skill by name: bones (installed as a plugin of Claude Code it is bones:bones)"
