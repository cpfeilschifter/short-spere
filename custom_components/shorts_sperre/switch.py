from __future__ import annotations

from homeassistant.components.switch import SwitchEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN
from .entity import ShortsSperreEntity

KEYS = {
    "limit_enabled": "mdi:timer-outline",
    "hours_enabled": "mdi:clock-time-eight-outline",
    "shorts_allowed": "mdi:play-box-multiple-outline",
    "youtube_blocked": "mdi:youtube-tv",
    "free_mode": "mdi:lock-open-variant-outline",
}


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, add: AddEntitiesCallback) -> None:
    hub = hass.data[DOMAIN][entry.entry_id]
    add(ShortsSperreSwitch(hub, entry, k, icon) for k, icon in KEYS.items())


class ShortsSperreSwitch(ShortsSperreEntity, SwitchEntity):
    def __init__(self, hub, entry, key, icon) -> None:
        super().__init__(hub, entry, key)
        self._attr_icon = icon

    @property
    def is_on(self) -> bool:
        return bool(self.hub.get(self.key))

    async def async_turn_on(self, **kwargs) -> None:
        await self.hub.async_set(self.key, True)

    async def async_turn_off(self, **kwargs) -> None:
        await self.hub.async_set(self.key, False)
