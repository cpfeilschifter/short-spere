"""Einrichtung über die Oberfläche."""
from __future__ import annotations

import secrets
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from .const import CONF_SECRET, DOMAIN


class ShortsSperreConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(
                title=user_input["name"],
                data={"name": user_input["name"], CONF_SECRET: secrets.token_urlsafe(24)},
            )
        return self.async_show_form(
            step_id="user",
            data_schema=vol.Schema({vol.Required("name", default="Kinder-PC"): str}),
        )
