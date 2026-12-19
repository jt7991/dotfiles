
FONT="Hack Nerd Font"
NERD_FONT="Hack Nerd Font"
source "$HOME/.config/sketchybar/plugins/colors.sh"
source "$HOME/.config/sketchybar/plugins/icons.sh"

# Set plugin directory for script paths
PLUGIN_DIR="$HOME/.config/sketchybar/plugins"

sketchybar 	--add event 				hide_stats   					                                      \
                --add event 				show_stats 					                                        \
                --add event 				toggle_stats 					                                      \
                                                                                                                                                      \
                --add item         	animator right                									            \
                --set animator     	drawing=off                  									              \
                                updates=on                   									              \
                                script="$HOME/.config/sketchybar/plugins/stats/toggle_stats.sh"   \
                --subscribe        	animator hide_stats show_stats toggle_stats


cpu=(
	label="loading"
	label.padding_left=0
	label.padding_right=0
	padding_left=3
	padding_right=3
	y_offset=2
	icon="$CPU"
	icon.font="$FONT:Bold:14.0"
	icon.y_offset=0
	label.y_offset=0
	icon.color=0xff7aa2f7
	update_freq=15
	mach_helper="$HELPER"
	script="$PLUGIN_DIR/stats/cpu.sh"
)

sketchybar 	--add item cpu.percent right 					\
						--set cpu.percent "${cpu[@]}"


separator_right=(
	icon=
	icon.font="$NERD_FONT:Regular:16.0"
	background.padding_left=10
	background.padding_right=15
	label.drawing=off
	click_script='sketchybar --trigger toggle_stats'
	icon.color=0xffa9b1d6
)

sketchybar  --add item separator_right right \
	          --set separator_right "${separator_right[@]}"
