-- Voxtype: hold Option + Shift + T to record, release to transcribe.
hs.hotkey.bind({ "alt", "shift" }, "t", function()
    hs.task.new("/opt/homebrew/bin/voxtype", function(exitCode, _, stderr)
        if exitCode ~= 0 then
            hs.alert.show("Voxtype: " .. stderr)
        end
    end, { "record", "start" }):start()
end, function()
    hs.task.new("/opt/homebrew/bin/voxtype", function(exitCode, _, stderr)
        if exitCode ~= 0 then
            hs.alert.show("Voxtype: " .. stderr)
        end
    end, { "record", "stop" }):start()
end)
