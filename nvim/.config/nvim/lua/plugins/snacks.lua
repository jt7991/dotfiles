return {
	"folke/snacks.nvim",
	opts = {
		notifier = {
			enabled = true,
			top_down = true,
		},
	},
	vim.keymap.set("n", "<leader>lg", function()
		require("snacks").lazygit()
	end),
}
