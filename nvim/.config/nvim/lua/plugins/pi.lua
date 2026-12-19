return {
  "pablopunk/pi.nvim",
  config = function()
    _G.__pi_force_notify_backend = true
    local pi = require("pi")

    local function ask(opts, command)
      pi.setup(opts)
      vim.cmd(command)
    end

    local luna = { provider = "openai-codex", model = "gpt-6.1-luna" }
    pi.setup(luna)

    vim.keymap.set("n", "<leader>aa", function()
      ask(luna, "PiAsk")
    end, { desc = "Ask Pi (Luna)" })

    vim.keymap.set("x", "<leader>aa", function()
      ask(luna, "PiAskSelection")
    end, { desc = "Ask Pi about selection (Luna)" })

    local sol = { provider = "openai-codex", model = "gpt-6.1-sol" }

    vim.keymap.set("n", "<leader>as", function()
      ask(sol, "PiAsk")
    end, { desc = "Ask Pi (Sol)" })

    vim.keymap.set("x", "<leader>as", function()
      ask(sol, "PiAskSelection")
    end, { desc = "Ask Pi about selection (Sol)" })
  end,
}
