	local setBufferKeymap = function(mode, keys, func, desc)
	vim.api.nvim_buf_set_keymap(0, mode, keys, func, {
		noremap = true,
		desc = desc,
	})
end

local keymaps_per_language = {
	{
		languages = { "typescript", "typescriptreact" },
		setupKeymaps = function()
			setBufferKeymap(
				"n",
				"<leader>cl",
				[[yiwo<C-r>=printf("console.log('%s',%s)",@", @")<CR><Esc>]],
				"Add log statement for variable under cursor"
			)
			setBufferKeymap(
				"v",
				"<leader>cl",
				[[yo<C-r>=printf("console.log('%s',%s)",@", @")<CR><Esc>]],
				"Add log statement for selected text"
			)
		end,
	},
	{
		languages = { "qf" },
		setupKeymaps = function()
			setBufferKeymap(
				"n",
				"dd",
				[[:lua require('keymapsPerFileType').remove_qf_item()<CR>]],
				"Remove item from quickfix list"
			)
		end,
	},
}

local remove_qf_item = function()
	local current_line = vim.fn.line(".")
	local qflist = vim.fn.getqflist()
	
	if current_line > 0 and current_line <= #qflist then
		table.remove(qflist, current_line)
		vim.fn.setqflist(qflist, "r")
		
		if #qflist == 0 then
			vim.cmd("close")
		elseif current_line > #qflist then
			vim.fn.setpos(".", { 0, #qflist, 0, 0 })
		end
	end
end

return {
	setup = function()
		for index, item in ipairs(keymaps_per_language) do
			vim.api.nvim_create_autocmd("FileType", {
				pattern = item.languages,
				callback = item.setupKeymaps,
			})
		end
	end,
	remove_qf_item = remove_qf_item,
}
