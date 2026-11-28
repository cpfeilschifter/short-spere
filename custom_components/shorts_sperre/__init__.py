"""Shorts-Sperre: Steuerung der Firefox-Erweiterung über Home Assistant."""
from __future__ import annotations

import json
import secrets

from aiohttp import web

from homeassistant.components.http import HomeAssistantView
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import API_PATH, CONF_SECRET, DOMAIN, PLATFORMS
from .hub import Hub

CORS = {"Access-Control-Allow-Origin": "*", "Cache-Control": "no-store"}


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    hubs: dict[str, Hub] = hass.data.setdefault(DOMAIN, {})
    hub = Hub(hass, entry.entry_id, entry.data[CONF_SECRET])
    await hub.async_load()
    hubs[entry.entry_id] = hub

    if not hass.data.get(f"{DOMAIN}_view"):
        hass.http.register_view(ShortsSperreView())
        hass.data[f"{DOMAIN}_view"] = True

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if ok:
        hass.data[DOMAIN].pop(entry.entry_id, None)
    return ok


def _find_hub(hass: HomeAssistant, secret: str) -> Hub | None:
    for hub in hass.data.get(DOMAIN, {}).values():
        if secrets.compare_digest(hub.secret, secret):
            return hub
    return None


class ShortsSperreView(HomeAssistantView):
    """Endpunkt für die Erweiterung. Geschützt durch das geheime Token in der URL."""

    url = API_PATH + "/{secret}"
    name = "api:shorts_sperre"
    requires_auth = False

    async def get(self, request: web.Request, secret: str) -> web.Response:
        hub = _find_hub(request.app["hass"], secret)
        if hub is None:
            return web.Response(status=404, headers=CORS)
        return web.json_response(hub.config_payload(), headers=CORS)

    async def post(self, request: web.Request, secret: str) -> web.Response:
        hub = _find_hub(request.app["hass"], secret)
        if hub is None:
            return web.Response(status=404, headers=CORS)
        try:
            raw = await request.content.read(4096)
            data = json.loads(raw or b"{}")
        except ValueError:
            return web.Response(status=400, headers=CORS)
        if isinstance(data, dict):
            hub.handle_report(data)
        return web.json_response(hub.config_payload(), headers=CORS)
