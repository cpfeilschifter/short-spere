from __future__ import annotations

from homeassistant.components.number import NumberEntity, NumberMode
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN
from .entity import ShortsSperreEntity

# key: (max, step, icon)
KEYS = {
    "daily_minutes": (720, 5, "mdi:calendar-week"),
    "weekend_minutes": (720, 5, "mdi:calendar-weekend"),
    "bonus_minutes": (240, 5, "mdi:timer-plus-outline"),
}


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, add: AddEntitiesCallback) -> None:
    hub = hass.data[DOMAIN][entry.entry_id]
    add(ShortsSperreNumber(hub, entry, k, *v) for k, v in KEYS.items())


class ShortsSperreNumber(ShortsSperreEntity, NumberEntity):
    _attr_native_min_value = 0
    _attr_native_unit_of_measurement = UnitOfTime.MINUTES
    _attr_mode = NumberMode.BOX

    def __init__(self, hub, entry, key, maximum, step, icon) -> None:
        super().__init__(hub, entry, key)
        self._attr_native_max_value = maximum
        self._attr_native_step = step
        self._attr_icon = icon

    @property
    def native_value(self) -> float:
        return self.hub.get(self.key)

    async def async_set_native_value(self, value: float) -> None:
        await self.hub.async_set(self.key, int(value))
