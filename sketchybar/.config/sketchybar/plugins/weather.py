#!/usr/bin/python3
"""Current weather in Fredericksburg, VA, from Open-Meteo (no API key)."""

import json
import os
import subprocess
from urllib.error import URLError
from urllib.request import urlopen


URL = (
    "https://api.open-meteo.com/v1/forecast?latitude=38.3032&longitude=-77.4605"
    "&current=temperature_2m,weather_code,is_day&temperature_unit=fahrenheit"
    "&timezone=America%2FNew_York"
)
# Nerd Font weather symbols, keyed by Open-Meteo's WMO condition codes.
ICONS = {
    0: "󰖙", 1: "󰖙", 2: "󰖕", 3: "󰖐",
    45: "󰖑", 48: "󰖑",
    51: "󰖗", 53: "󰖗", 55: "󰖗", 56: "󰖗", 57: "󰖗",
    61: "󰖗", 63: "󰖗", 65: "󰖗", 66: "󰖗", 67: "󰖗",
    71: "󰖘", 73: "󰖘", 75: "󰖘", 77: "󰖘",
    80: "󰖗", 81: "󰖗", 82: "󰖗", 85: "󰖘", 86: "󰖘",
    95: "󰖓", 96: "󰖓", 99: "󰖓",
}


def weather_label(data):
    current = data["current"]
    temperature = round(current["temperature_2m"])
    return f"{temperature}°F"


def weather_icon(data):
    current = data["current"]
    if current["weather_code"] in (0, 1) and current["is_day"] == 0:
        return "󰖔"
    return ICONS.get(current["weather_code"], "󰖐")


def main():
    try:
        with urlopen(URL, timeout=10) as response:
            data = json.load(response)
            label = weather_label(data)
            icon = weather_icon(data)
    except (URLError, OSError, ValueError, KeyError, TypeError):
        label = "unavailable"
        icon = "󰖐"
    subprocess.run(
        ["/opt/homebrew/bin/sketchybar", "--set", os.environ.get("NAME", "weather"),
         f"label={label}", f"icon={icon}"],
        check=True,
    )


if __name__ == "__main__":
    main()
