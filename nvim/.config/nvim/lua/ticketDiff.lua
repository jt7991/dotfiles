local function notify_error(message)
  vim.notify(message, vim.log.levels.ERROR, { title = "TicketDiff" })
end

local function get_current_branch()
  local branch = vim.fn.systemlist({ "git", "branch", "--show-current" })[1]
  if vim.v.shell_error ~= 0 or not branch or branch == "" then
    notify_error("Open Neovim in a worktree on a named branch")
    return nil
  end

  return branch
end

local function find_parent_branch(ticket_branch)
  local branch_line = string.format("**Branch:** `%s`", ticket_branch)
  local ticket_paths = vim.fn.glob(vim.fn.expand("~/docs/*/issues/*.md"), false, true)
  local matches = {}

  for _, ticket_path in ipairs(ticket_paths) do
    local has_branch = false
    local parent_branch = nil

    for _, line in ipairs(vim.fn.readfile(ticket_path)) do
      if line == branch_line then
        has_branch = true
      end

      parent_branch = parent_branch or line:match("^%*%*Parent branch:%*%*%s+`([^`]+)`%s*$")
    end

    if has_branch then
      table.insert(matches, { parent_branch = parent_branch, ticket_path = ticket_path })
    end
  end

  if #matches == 0 then
    notify_error(string.format("No ~/docs ticket records branch %s; pass a base with :TicketDiff <branch>", ticket_branch))
    return nil
  end

  if #matches > 1 then
    notify_error(string.format("Multiple ~/docs tickets record branch %s", ticket_branch))
    return nil
  end

  if not matches[1].parent_branch then
    notify_error(string.format("Ticket %s has no Parent branch metadata", matches[1].ticket_path))
    return nil
  end

  return matches[1].parent_branch
end

local function complete_branches(argument_lead)
  local branches = vim.fn.systemlist({
    "git",
    "for-each-ref",
    "--format=%(refname:short)",
    "refs/heads",
    "refs/remotes",
  })

  return vim.tbl_filter(function(branch)
    return vim.startswith(branch, argument_lead)
  end, branches)
end

return {
  setup = function()
    vim.api.nvim_create_user_command("TicketDiff", function(arguments)
      local ticket_branch = get_current_branch()
      if not ticket_branch then
        return
      end

      local base_branch = arguments.args ~= "" and arguments.args or find_parent_branch(ticket_branch)
      if not base_branch then
        return
      end

      if not base_branch:match("^[%w%._/%-]+$") then
        notify_error(string.format("Unsupported base branch: %s", base_branch))
        return
      end

      vim.fn.system({ "git", "rev-parse", "--verify", base_branch .. "^{commit}" })
      if vim.v.shell_error ~= 0 then
        notify_error(string.format("Base branch does not resolve: %s", base_branch))
        return
      end

      vim.cmd("Git difftool -y " .. base_branch .. "...HEAD")
    end, {
      nargs = "?",
      complete = complete_branches,
      desc = "Open every ticket diff against its recorded parent branch",
    })

    vim.keymap.set("n", "<leader>gd", "<cmd>TicketDiff<CR>", { desc = "[G]it ticket [D]iff" })
  end,
}
