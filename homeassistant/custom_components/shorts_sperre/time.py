from __future__ import annotations

from datetime import time

from homeassistant.components.time import TimeEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN
from .entity import ShortsSperreEntity

KEYS = {"allowed_from": "mdi:clock-start", "allowed_to": "mdi:clock-end"}


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, add: AddEntitiesCallback) -> None:
    hub = hass.data[DOMAIN][entry.entry_id]
    add(ShortsSperreTime(hub, entry, k, icon) for k, icon in KEYS.items())


class ShortsSperreTime(ShortsSperreEntity, TimeEntity):
    def __init__(self, hub, entry, key, icon) -> None:
        super().__init__(hub, entry, key)
        self._attr_icon = icon

    @property
    def native_value(self) -> time:
        h, m = self.hub.get(self.key).split(":")
        return time(int(h), int(m))

    async def async_set_value(self, value: time) -> None:
        await self.hub.async_set(self.key, value.strftime("%H:%M"))
