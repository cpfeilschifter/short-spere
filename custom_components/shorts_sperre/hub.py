"""Zustand eines Geräts/Kindes: Einstellungen (gespeichert) und letzter Bericht der Erweiterung."""
from __future__ import annotations

from collections.abc import Callable
from datetime import datetime
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DEFAULTS, DOMAIN


def _today() -> str:
    return dt_util.now().date().isoformat()


class Hub:
    """Hält Einstellungen und Nutzungsdaten für einen Config-Entry."""

    def __init__(self, hass: HomeAssistant, entry_id: str, secret: str) -> None:
        self.hass = hass
        self.entry_id = entry_id
        self.secret = secret
        self._store: Store = Store(hass, 1, f"{DOMAIN}.{entry_id}")
        self.settings: dict[str, Any] = dict(DEFAULTS)
        self.report: dict[str, Any] = {}
        self.last_seen: datetime | None = None
        self._listeners: list[Callable[[], None]] = []

    async def async_load(self) -> None:
        data = await self._store.async_load() or {}
        self.settings.update({k: v for k, v in data.items() if k in DEFAULTS})

    # ---------- Listener ----------
    @callback
    def add_listener(self, cb: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(cb)
        return lambda: self._listeners.remove(cb)

    @callback
    def _notify(self) -> None:
        for cb in list(self._listeners):
            cb()

    # ---------- Einstellungen ----------
    def get(self, key: str) -> Any:
        if key == "bonus_minutes" and self.settings.get("bonus_date") != _today():
            return 0
        return self.settings[key]

    async def async_set(self, key: str, value: Any) -> None:
        self.settings[key] = value
        if key == "bonus_minutes":
            self.settings["bonus_date"] = _today()
        await self._store.async_save(self.settings)
        self._notify()

    def config_payload(self) -> dict[str, Any]:
        """Was die Erweiterung bekommt."""
        limit = self.get("limit_enabled")
        return {
            "dailyYoutubeMinutes": int(self.get("daily_minutes")) if limit else None,
            "weekendYoutubeMinutes": int(self.get("weekend_minutes")) if limit else None,
            "bonusMinutes": int(self.get("bonus_minutes")),
            "allowedHours": f"{self.get('allowed_from')}-{self.get('allowed_to')}"
            if self.get("hours_enabled") else None,
            "shortsAllowed": bool(self.get("shorts_allowed")),
            "youtubeBlocked": bool(self.get("youtube_blocked")),
            "freeMode": bool(self.get("free_mode")),
            "date": _today(),
        }

    # ---------- Bericht der Erweiterung ----------
    @callback
    def handle_report(self, data: dict[str, Any]) -> None:
        def num(v: Any) -> float | None:
            return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) else None

        self.report = {
            "date": str(data.get("date", ""))[:10],
            "usedSec": num(data.get("usedSec")),
            "remainingSec": num(data.get("remainingSec")),
            "status": str(data.get("status", ""))[:20],
        }
        self.last_seen = dt_util.utcnow()
        self._notify()

    def report_today(self) -> dict[str, Any]:
        return self.report if self.report.get("date") == _today() else {}
