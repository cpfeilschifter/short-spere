from __future__ import annotations

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory, UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import API_PATH, DOMAIN
from .entity import ShortsSperreEntity

STATUS = ["aktiv", "freigegeben", "limit", "uhrzeit", "gesperrt"]


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, add: AddEntitiesCallback) -> None:
    hub = hass.data[DOMAIN][entry.entry_id]
    add([
        MinutesSensor(hub, entry, "used_today", "usedSec", "mdi:timer-sand"),
        MinutesSensor(hub, entry, "remaining_today", "remainingSec", "mdi:timer-sand-complete"),
        StatusSensor(hub, entry, "status"),
        LastSeenSensor(hub, entry, "last_seen"),
        UrlSensor(hub, entry, "api_path"),
    ])


class MinutesSensor(ShortsSperreEntity, SensorEntity):
    _attr_device_class = SensorDeviceClass.DURATION
    _attr_native_unit_of_measurement = UnitOfTime.MINUTES
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, hub, entry, key, field, icon) -> None:
        super().__init__(hub, entry, key)
        self.field = field
        self._attr_icon = icon

    @property
    def native_value(self) -> int | None:
        rep = self.hub.report_today()
        if self.field == "usedSec":
            return round((rep.get("usedSec") or 0) / 60)
        sec = rep.get("remainingSec")
        return None if sec is None else round(sec / 60)


class StatusSensor(ShortsSperreEntity, SensorEntity):
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = STATUS
    _attr_icon = "mdi:shield-check-outline"

    @property
    def native_value(self) -> str | None:
        status = self.hub.report.get("status")
        return status if status in STATUS else None


class LastSeenSensor(ShortsSperreEntity, SensorEntity):
    _attr_device_class = SensorDeviceClass.TIMESTAMP
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    @property
    def native_value(self):
        return self.hub.last_seen


class UrlSensor(ShortsSperreEntity, SensorEntity):
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_icon = "mdi:link-variant"

    @property
    def native_value(self) -> str:
        return f"{API_PATH}/{self.hub.secret}"
