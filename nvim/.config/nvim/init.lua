vim.g.mapleader = " "
vim.g.maplocalleader = " "
vim.opt.tabstop = 2
vim.opt.shiftwidth = 2
vim.opt.softtabstop = 2
vim.opt.expandtab = true
vim.g.loaded_netrw = 1
vim.g.loaded_netrwPlugin = 1
vim.opt.swapfile = false

vim.opt.spelllang = "en_us"
vim.opt.spell = true
-- Install package manager
--    https://github.com/folke/lazy.nvim
--    `:help lazy.nvim.txt` for more info
local lazypath = vim.fn.stdpath("data") .. "/lazy/lazy.nvim"
if not vim.loop.fs_stat(lazypath) then
  vim.fn.system({
    "git",
    "clone",
    "--filter=blob:none",
    "https://github.com/folke/lazy.nvim.git",
    "--branch=stable", -- latest stable release
    lazypath,
  })
end

vim.opt.rtp:prepend(lazypath)

require("lazy").setup({
  "tpope/vim-fugitive",
  "tpope/vim-rhubarb",
  "tpope/vim-abolish",
  "tpope/vim-surround",
  "tpope/vim-repeat",
  -- "github/copilot.vim",
  "mbbill/undotree",
  -- Detect tabstop and shiftwidth automatically
  "tpope/vim-sleuth",
  "smithbm2316/centerpad.nvim",
  -- Useful plugin to show you pending keybinds.
  { "folke/which-key.nvim", opts = {} },
  {
    -- `lazydev` configures Lua LSP for your Neovim config, runtime and plugins
    -- used for completion, annotations and signatures of Neovim apis
    "folke/lazydev.nvim",
    ft = "lua",
    opts = {
      library = {
        -- Load luvit types when the `vim.uv` word is found
        { path = "luvit-meta/library", words = { "vim%.uv" } },
      },
    },
  },
  {
    -- Add indentation guides even on blank lines
    "lukas-reineke/indent-blankline.nvim",
    main = "ibl",
  },

  { "numToStr/Comment.nvim", opts = {} },

  { import = "plugins" },

  {},
})
-- [[ Setting options ]]
-- See `:help vim.o`
-- NOTE: You can change these options as you wish!

-- Set highlight on search
vim.o.hlsearch = false

-- Make line numbers default
vim.wo.number = true

-- Relative line numbers
vim.wo.relativenumber = true

-- Enable mouse mode
vim.o.mouse = "a"

-- Sync clipboard between OS and Neovim.
--  Remove this option if you want your OS clipboard to remain independent.
--  See `:help 'clipboard'`
vim.o.clipboard = "unnamedplus"

-- Enable break indent
vim.o.breakindent = true

-- Save undo history
vim.o.undofile = true

-- Case-insensitive searching UNLESS \C or capital in search
vim.o.ignorecase = true
vim.o.smartcase = true

-- Keep signcolumn on by default
vim.wo.signcolumn = "yes"

-- Decrease update time
vim.o.updatetime = 1000
vim.o.timeoutlen = 300

-- Set completeopt to have a better completion experience
vim.o.completeopt = "menuone,noselect"

-- NOTE: You should make sure your terminal supports this
vim.opt.termguicolors = true
vim.opt.cursorline = true
-- [[ Basic Keymaps ]]

-- Keymaps for better default experience
-- See `:help vim.keymap.set()`
vim.keymap.set({ "n", "v" }, "<Space>", "<Nop>", { silent = true })

-- Remap for dealing with word wrap
vim.keymap.set("n", "k", "v:count == 0 ? 'gk' : 'k'", { expr = true, silent = true })
vim.keymap.set("n", "j", "v:count == 0 ? 'gj' : 'j'", { expr = true, silent = true })

-- [[ Highlight on yank ]]
-- See `:help vim.highlight.on_yank()`
local highlight_group = vim.api.nvim_create_augroup("YankHighlight", { clear = true })
vim.api.nvim_create_autocmd("TextYankPost", {
  callback = function()
    vim.highlight.on_yank()
  end,
  group = highlight_group,
  pattern = "*",
})

-- Diagnostic keymaps
vim.keymap.set("n", "[d", vim.diagnostic.goto_prev, { desc = "Go to previous diagnostic message" })
vim.keymap.set("n", "]d", vim.diagnostic.goto_next, { desc = "Go to next diagnostic message" })
vim.keymap.set("n", "<leader>e", vim.diagnostic.open_float, { desc = "Open floating diagnostic message" })
vim.keymap.set("n", "<leader>q", vim.diagnostic.setloclist, { desc = "Open diagnostics list" })

-- [[ Configure nvim-cmp ]]
-- See `:help cmp`

-- Copilot settings
vim.g.copilot_no_tab_map = true
vim.g.copilot_assume_mapped = true

-- vim.api.nvim_set_keymap("i", "<C-l>", 'copilot#Accept("<CR>")', { silent = true, expr = true })

vim.keymap.set("n", "<C-d>", "<C-d>zz")
vim.keymap.set("n", "<C-u>", "<C-u>zz")

vim.keymap.set("n", "U", "<cmd>UndotreeToggle<CR>")

vim.keymap.set(
  "n",
  "<leader>s",
  [[:%s/\<<C-r><C-w>\>/<C-r><C-w>/gI<Left><Left><Left>]],
  { desc = "Search And Replace The Word Under The Cursor" }
)

vim.keymap.set(
  "v",
  "<leader>s",
  [["ny:%s/\<<C-r>n\>/<C-r>n/gI<Left><Left><Left>]],
  { desc = "Search And Replace The selected text" }
)

vim.api.nvim_set_keymap(
  "n",
  "<leader>z",
  "<cmd>lua require'centerpad'.toggle{ leftpad = 100, rightpad = 100 }<cr>",
  { silent = true, noremap = true, desc = "Centerpad" }
)
vim.keymap.set("n", "<M-j>", "<cmd>cn<CR>", { desc = "Quickfix move down", noremap = true })
vim.keymap.set("n", "<M-k>", "<cmd>cp<CR>", { desc = "Quickfix move up", noremap = true })

vim.api.nvim_create_user_command("QfLint", require("quickLint").addLintOutputToQf, {})
vim.api.nvim_create_user_command("QfTypes", require("quickLint").addTypeCheckOutputToQuickfixList, {})
vim.api.nvim_create_user_command("QfComments", require("qfComments").add_pr_comments_to_qf, {})
vim.api.nvim_create_user_command("QfAll", require("quickLint").addTypescriptDiagnosticsToQuickfix, {})
vim.api.nvim_create_user_command("TsToZod", require("tsToZod").convert_selected_to_zod, { range = true })
require("interactiveFixConsole")

vim.api.nvim_create_user_command("PrCreate", ":!gh pr create --web", {})

local function get_love_project_dir()
  local file_dir = vim.fn.expand("%:p:h")
  local root = vim.fs.find("main.lua", { upward = true, path = file_dir })[1]

  if not root then
    vim.notify("No main.lua found for Love project", vim.log.levels.ERROR)
    return nil
  end

  return vim.fs.dirname(root)
end

local function open_love_term(cmd)
  vim.cmd("botright new")
  vim.cmd("resize 12")
  vim.bo.buflisted = false
  vim.fn.termopen(cmd)
end

vim.api.nvim_create_user_command("LoveRun", function()
  local project_dir = get_love_project_dir()
  if not project_dir then
    return
  end

  open_love_term({ "love", project_dir })
end, {})

vim.api.nvim_create_user_command("LoveWatch", function()
  local project_dir = get_love_project_dir()
  if not project_dir then
    return
  end

  open_love_term({ project_dir .. "/dev-love-watch.sh", project_dir })
end, {})

local function smart_window_navigation(direction)
  local yabai_directions = {
    h = "west",
    j = "south",
    k = "north",
    l = "east",
  }

  local current_win = vim.api.nvim_get_current_win()

  vim.cmd("wincmd " .. direction)

  local new_win = vim.api.nvim_get_current_win()

  if current_win == new_win then
    local yabai_dir = yabai_directions[direction]
    vim.fn.system({ "yabai", "-m", "window", "--focus", yabai_dir })
  end
end

vim.keymap.set("n", "<A-h>", function()
  smart_window_navigation("h")
end, { desc = "Navigate left or focus Yabai window west" })

vim.keymap.set("n", "<A-j>", function()
  smart_window_navigation("j")
end, { desc = "Navigate down or focus Yabai window south" })

vim.keymap.set("n", "<A-k>", function()
  smart_window_navigation("k")
end, { desc = "Navigate up or focus Yabai window north" })

vim.keymap.set("n", "<A-l>", function()
  smart_window_navigation("l")
end, { desc = "Navigate right or focus Yabai window east" })

vim.keymap.set("n", "<C-A-j>", "<cmd>cn<CR>", { desc = "Quickfix move down", noremap = true })
vim.keymap.set("n", "<C-A-k>", "<cmd>cp<CR>", { desc = "Quickfix move up", noremap = true })

require("keymapsPerFileType").setup()
require("biome").setup()
require("ticketDiff").setup()
-- vim.keymap.set(
--   "n",
--   "<leader>lg",
--   require("launchLazyGit").open_lazygit_in_kitty,
--   { desc = "Launch lazy git", noremap = true }
-- )

vim.filetype.add({
  extension = {
    templ = "templ",
  },
})

vim.g.neoformat_basic_format_retab = 1

vim.api.nvim_create_autocmd({ "BufRead", "BufNewFile" }, {
  pattern = "*.code-snippets",
  callback = function()
    vim.bo.filetype = "json"
  end,
})

-- Safely delete default gr keymaps to avoid errors if they don't exist in a mode
for _, key in ipairs({ "gra", "grr", "gri", "grn" }) do
  pcall(vim.keymap.del, "n", key)
  pcall(vim.keymap.del, "x", key)
end

-- The line beneath this is called `modeline`. See `:help modeline`
-- vim: ts=2 sts=2 sw=2 et
