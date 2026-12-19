import AppKit
import EventKit
import Foundation

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let store = EKEventStore()
let sketchybar = "/opt/homebrew/bin/sketchybar"

func setLabel(_ label: String) {
    let process = Process()
    process.executableURL = URL(fileURLWithPath: sketchybar)
    process.arguments = ["--set", "next_event", "label=\(label)"]
    try? process.run()
    process.waitUntilExit()
}

func meetURL(in details: String) -> URL? {
    let pattern = #"https?://meet\.google\.com/[a-z]{3}-[a-z]{4}-[a-z]{3}\b"#
    guard let range = details.range(of: pattern, options: [.regularExpression, .caseInsensitive]) else { return nil }
    return URL(string: String(details[range]))
}

func eventDetails(_ event: EKEvent) -> String {
    [event.url?.absoluteString, event.location, event.notes].compactMap { $0 }.joined(separator: "\n")
}

func openMeeting(_ event: EKEvent?) {
    let url = event.flatMap { meetURL(in: eventDetails($0)) } ?? URL(string: "https://calendar.google.com/calendar/r")!
    NSWorkspace.shared.open(url)
}

func isMeeting(title: String, details: String, hasOtherAttendees: Bool) -> Bool {
    let blocked = #"\b(ooo|out[ -]+of[ -]+office|vacation|focus[ -]+time)\b"#
    if title.range(of: blocked, options: [.regularExpression, .caseInsensitive]) != nil {
        return false
    }
    return hasOtherAttendees || meetURL(in: details) != nil
}

func update() {
    let sourceID = CommandLine.arguments.dropFirst().first ?? "--list"
    if sourceID == "--list" {
        let sources = store.sources.map { ["id": $0.sourceIdentifier, "title": $0.title, "type": $0.sourceType.rawValue] as [String: Any] }
        let directory = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".cache/sketchybar")
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        if let data = try? JSONSerialization.data(withJSONObject: sources, options: .prettyPrinted) {
            try? data.write(to: directory.appendingPathComponent("calendar-sources.json"))
        }
        return
    }
    let calendars = store.calendars(for: .event).filter { $0.source.sourceIdentifier == sourceID }
    let shouldOpen = CommandLine.arguments.contains("--open")
    guard !calendars.isEmpty else {
        if shouldOpen { openMeeting(nil) } else { setLabel("Google calendar unavailable") }
        return
    }
    let now = Date()
    let end = Calendar.current.date(byAdding: .day, value: 7, to: now)!
    let predicate = store.predicateForEvents(withStart: now, end: end, calendars: calendars)
    let events = store.events(matching: predicate).filter {
        !$0.isAllDay && $0.endDate > now && $0.status != .canceled &&
        !($0.attendees?.contains { $0.isCurrentUser && $0.participantStatus == .declined } ?? false) &&
        isMeeting(
            title: $0.title ?? "",
            details: eventDetails($0),
            hasOtherAttendees: $0.attendees?.contains { !$0.isCurrentUser && $0.participantStatus != .declined } ?? false
        )
    }.sorted { $0.startDate < $1.startDate }
    if shouldOpen {
        openMeeting(events.first)
        return
    }
    guard let event = events.first else { setLabel("No upcoming meetings"); return }
    let minutes = max(1, Int(ceil(event.startDate.timeIntervalSince(now) / 60)))
    let when: String
    if event.startDate <= now {
        when = "now"
    } else if minutes < 60 {
        when = "in \(minutes)m"
    } else {
        let formatter = DateFormatter()
        formatter.dateFormat = Calendar.current.isDateInToday(event.startDate) ? "h:mm a" : "EEE h:mm a"
        when = formatter.string(from: event.startDate)
    }
    let title = (event.title ?? "Untitled event").replacingOccurrences(of: "\n", with: " ")
    let shortTitle = title.count > 26 ? String(title.prefix(25)) + "…" : title
    setLabel("\(shortTitle) · \(when)")
}

let status = EKEventStore.authorizationStatus(for: .event)
if status == .notDetermined {
    store.requestFullAccessToEvents { granted, _ in
        DispatchQueue.main.async {
            if granted { update() } else { setLabel("Allow calendar access") }
            exit(0)
        }
    }
    app.run()
} else if status == .fullAccess || status == .authorized {
    update()
} else {
    setLabel("Allow calendar access")
}
