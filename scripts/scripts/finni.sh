
echo "Loading finni.sh"
function startBackend() {
  cd ~/finni
  npx nx run backend:start:local
}

function startMissionControlFrontend() {
  cd ~/finni
  npx nx run mission-control:start:local
}

function startFotivityFrontend() {
  cd ~/finni
  npx nx run fotivity:start:local
}

function startFotivityApp() {
  cd ~/finni
  tmux split-window -h "zsh -c 'source ~/.zshrc; startFotivityFrontend; exec zsh'"
  startBackend
  npx nx run fotivity-app:start:local
}

function startMissionControlApp() {
  cd ~/finni
  tmux split-window -h "zsh -c 'source ~/.zshrc; startMissionControlFrontend; exec zsh'"
  startBackend
  npx nx run mission-control-app:start:local
}
