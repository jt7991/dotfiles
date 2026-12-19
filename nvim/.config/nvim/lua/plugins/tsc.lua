return {
	"dmmulroy/tsc.nvim",
	config = function()
		require("tsc").setup({
			bin_path = vim.fn.stdpath("data") .. "/mason/bin/tsc",
			run_as_monorepo = false,
			use_diagnostics = false,
			flags = "--noEmit --emitDeclarationOnly false",
		})
	end,
}
