return {
  setup = function()
    vim.api.nvim_create_user_command("Lint", "cexpr system('biome check --diagnostic-level=warn')", {})
  end,
}
