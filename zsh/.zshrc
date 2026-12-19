# If you come from bash you might have to change your $PATH.
# export PATH=$HOME/bin:$HOME/.local/bin:/usr/local/bin:$PATH

# Path to your Oh My Zsh installation.
export ZSH="$HOME/.oh-my-zsh"

# Set name of the theme to load --- if set to "random", it will
# load a random theme each time Oh My Zsh is loaded, in which case,
# to know which specific one was loaded, run: echo $RANDOM_THEME
# See https://github.com/ohmyzsh/ohmyzsh/wiki/Themes
ZSH_THEME="robbyrussell"

# Set list of themes to pick from when loading at random
# Setting this variable when ZSH_THEME=random will cause zsh to load
# a theme from this variable instead of looking in $ZSH/themes/
# If set to an empty array, this variable will have no effect.
# ZSH_THEME_RANDOM_CANDIDATES=( "robbyrussell" "agnoster" )

# Uncomment the following line to use case-sensitive completion.
# CASE_SENSITIVE="true"

# Uncomment the following line to use hyphen-insensitive completion.
# Case-sensitive completion must be off. _ and - will be interchangeable.
# HYPHEN_INSENSITIVE="true"

# Uncomment one of the following lines to change the auto-update behavior
# zstyle ':omz:update' mode disabled  # disable automatic updates
# zstyle ':omz:update' mode auto      # update automatically without asking
# zstyle ':omz:update' mode reminder  # just remind me to update when it's time

# Uncomment the following line to change how often to auto-update (in days).
# zstyle ':omz:update' frequency 13

# Uncomment the following line if pasting URLs and other text is messed up.
# DISABLE_MAGIC_FUNCTIONS="true"

# Uncomment the following line to disable colors in ls.
# DISABLE_LS_COLORS="true"

# Uncomment the following line to disable auto-setting terminal title.
# DISABLE_AUTO_TITLE="true"

# Uncomment the following line to enable command auto-correction.
# ENABLE_CORRECTION="true"

# Uncomment the following line to display red dots whilst waiting for completion.
# You can also set it to another string to have that shown instead of the default red dots.
# e.g. COMPLETION_WAITING_DOTS="%F{yellow}waiting...%f"
# Caution: this setting can cause issues with multiline prompts in zsh < 5.7.1 (see #5765)
# COMPLETION_WAITING_DOTS="true"

# Uncomment the following line if you want to disable marking untracked files
# under VCS as dirty. This makes repository status check for large repositories
# much, much faster.
# DISABLE_UNTRACKED_FILES_DIRTY="true"

# Uncomment the following line if you want to change the command execution time
# stamp shown in the history command output.
# You can set one of the optional three formats:
# "mm/dd/yyyy"|"dd.mm.yyyy"|"yyyy-mm-dd"
# or set a custom format using the strftime function format specifications,
# see 'man strftime' for details.
# HIST_STAMPS="mm/dd/yyyy"

# Would you like to use another custom folder than $ZSH/custom?
# ZSH_CUSTOM=/path/to/new-custom-folder

# Which plugins would you like to load?
# Standard plugins can be found in $ZSH/plugins/
# Custom plugins may be added to $ZSH_CUSTOM/plugins/
# Example format: plugins=(rails git textmate ruby lighthouse)
# Add wisely, as too many plugins slow down shell startup.
plugins=(git)

source $ZSH/oh-my-zsh.sh

# User configuration

# export MANPATH="/usr/local/man:$MANPATH"

# You may need to manually set your language environment
export LANG=en_US.UTF-8
export LC_CTYPE=en_US.UTF-8

# Preferred editor for local and remote sessions
# if [[ -n $SSH_CONNECTION ]]; then
#   export EDITOR='vim'
# else
#   export EDITOR='mvim'
# fi

# Compilation flags
# export ARCHFLAGS="-arch $(uname -m)"

# Set personal aliases, overriding those provided by Oh My Zsh libs,
# plugins, and themes. Aliases can be placed here, though Oh My Zsh
# users are encouraged to define aliases within a top-level file in
# the $ZSH_CUSTOM folder, with .zsh extension. Examples:
# - $ZSH_CUSTOM/aliases.zsh
# - $ZSH_CUSTOM/macos.zsh
# For a full list of active aliases, run `alias`.
#
# Example aliases
# alias zshconfig="mate ~/.zshrc"
# alias ohmyzsh="mate ~/.oh-my-zsh"

export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"  # This loads nvm
[ -s "$NVM_DIR/bash_completion" ] && \. "$NVM_DIR/bash_completion"  # This loads nvm bash_completion
nvm use 22

eval "$(zoxide init zsh --cmd cd)"

function cd() {
  if [[ $# -eq 1 && -d "$1" ]]; then
    builtin cd "$1"
    return
  fi

  if [[ $# -eq 1 ]]; then
    local finni_package=""
    case "$1" in
      backend | be)
        finni_package="backend"
        ;;
      mission-control | mc)
        finni_package="mission-control"
        ;;
      fotivity | orbit)
        finni_package="fotivity"
        ;;
      den)
        finni_package="den"
        ;;
      parent-portal | pp)
        finni_package="parent-portal"
        ;;
      parent-portal-mobile | ppm)
        finni_package="parent-portal-mobile"
        ;;
    esac

    if [[ -n "$finni_package" ]]; then
      local git_root
      git_root="$(git rev-parse --show-toplevel 2>/dev/null)"
      if [[ -n "$git_root" && -d "$git_root/packages/$finni_package" ]]; then
        builtin cd "$git_root/packages/$finni_package"
        return
      fi
    fi
  fi

  __zoxide_z "$@"
}

source ~/scripts/finni.sh

function fin() {
  if [[ "$1" == "wt" && $# -eq 1 ]]; then
    local fin_worktree
    fin_worktree="$(~/bin/fin wt)" || return
    [[ -n "$fin_worktree" ]] && builtin cd "$fin_worktree"
    return
  fi

  ~/bin/fin "$@"
}

export NODE_OPTIONS=--max-old-space-size=8192

# bun completions
[ -s "/Users/jacobtraunero/.bun/_bun" ] && source "/Users/jacobtraunero/.bun/_bun"

# bun
export BUN_INSTALL="$HOME/.bun"
export PATH="$BUN_INSTALL/bin:$PATH"
. "/Users/jacobtraunero/.deno/env"

# Golang environment variables
export GOROOT=$(brew --prefix go)/libexec
export GOPATH=$HOME/go
export PATH=$HOME/fabric:$GOPATH/bin:$GOROOT/bin:$HOME/.local/bin:$HOME/bin:$PATH
export PATH="/Users/jacobtraunero/.config/herd-lite/bin:$PATH"
export PHP_INI_SCAN_DIR="/Users/jacobtraunero/.config/herd-lite/bin:$PHP_INI_SCAN_DIR"
export HUSKY=1
export EDITOR="nvim"
export VISUAL="nvim"
export DOCKER_HOST="unix://${HOME}/.colima/default/docker.sock"

alias ls='eza --icons --group-directories-first'

# Common aliases for different views
alias l='eza -l --icons --group-directories-first'
alias la='eza -la --icons --group-directories-first'
alias ll='eza -l --icons --group-directories-first --git'
alias tree='eza -T --icons --group-directories-first'
# Set up fzf key bindings and fuzzy completion
source <(fzf --zsh)

# opencode
export PATH=/Users/jacobtraunero/.opencode/bin:$PATH

# pnpm
export PNPM_HOME="/Users/jacobtraunero/Library/pnpm"
case ":$PATH:" in
  *":$PNPM_HOME/bin:"*) ;;
  *) export PATH="$PNPM_HOME/bin:$PATH" ;;
esac
# pnpm end

# Antigravity (T3 Code) quota/credits shortcuts
_agy() {
  GEMINI_HOME="$HOME/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32" \
  AGY_ACP_FORCE_FILE_STORAGE=1 \
  $HOME/.t3/tools/antigravity-acp/darwin-arm64/versions/*/antigravity(om[1]) "$@"
}
alias agy-usage='_agy -p /usage'
alias agy-credits='_agy -p /credits'

# Machine-local credentials and overrides (never tracked).
[[ -f "$HOME/.zshrc.local" ]] && source "$HOME/.zshrc.local"
