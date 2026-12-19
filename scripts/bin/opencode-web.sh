#!/bin/zsh
export PATH="/Users/jacobtraunero/.opencode/bin:/opt/homebrew/bin:/usr/local/bin:/Users/jacobtraunero/.nvm/versions/node/v20.18.0/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"

exec /Users/jacobtraunero/.opencode/bin/opencode web --hostname 0.0.0.0 --port=7001
