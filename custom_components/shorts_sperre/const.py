"""Konstanten für Shorts-Sperre."""
DOMAIN = "shorts_sperre"
CONF_SECRET = "secret"
API_PATH = "/api/shorts_sperre"
PLATFORMS = ["number", "sensor", "switch", "time"]

DEFAULTS = {
    "limit_enabled": True,
    "daily_minutes": 60,
    "weekend_minutes": 120,
    "hours_enabled": False,
    "allowed_from": "07:00",
    "allowed_to": "20:00",
    "shorts_allowed": False,
    "youtube_blocked": False,
    "free_mode": False,
    "bonus_minutes": 0,
    "bonus_date": None,
}
