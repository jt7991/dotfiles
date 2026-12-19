#!/usr/bin/env bash
#$PLUGIN_DIR/stats/scripts/cpu.sh

source "$HOME/.config/sketchybar/plugins/icons.sh"

CPU_USAGE=$(top -l 2 | grep -E "^CPU" | tail -1 | awk '{ printf "%.0f%%", $3 + $5 }')
RAM_USAGE=$(memory_pressure | awk '/System-wide memory free percentage:/ { printf "%.0f%%", 100-$5 }')

sketchybar -m --set "$NAME" label="$CPU_USAGE $MEMORY $RAM_USAGE"
