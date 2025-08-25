"""OpenRouter LLM client.

Wraps the HTTP API for OpenRouter to send chat completions requests. This
client supports optional JSON mode and implements a simple retry mechanism.
"""

import json
import time
from typing import Any, Dict, List, Optional, Union

import httpx  # type: ignore

from ..config import settings


class OpenRouterError(Exception):
    """Generic error raised by the LLM client."""


async def complete(
    messages: List[Dict[str, str]],
    model: str,
    temperature: float,
    max_tokens: int,
    json_mode: bool = False,
    timeout: int = 60,
) -> Union[str, Dict[str, Any]]:
    """Call the OpenRouter chat completion endpoint.

    :param messages: a list of message dicts (role/content)
    :param model: model identifier
    :param temperature: sampling temperature
    :param max_tokens: maximum number of tokens to generate
    :param json_mode: if True, expect JSON and return parsed dict
    :param timeout: request timeout in seconds
    :return: response content (string or dict)
    :raises OpenRouterError: on HTTP or parse error
    """
    if not settings.openrouter_api_key:
        raise OpenRouterError("OPENROUTER_API_KEY is not configured")
    url = "https://openrouter.ai/api/v1/chat/completions"
    headers = {"Authorization": f"Bearer {settings.openrouter_api_key}"}
    payload = {
        "model": model,
        "temperature": temperature,
        "max_tokens": max_tokens,
        "messages": messages,
    }
    if json_mode:
        payload["response_format"] = {"type": "json_object"}
    retries = 3
    delay = 1
    for attempt in range(retries):
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                resp = await client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            data = resp.json()
            content = data["choices"][0]["message"]["content"]
            if json_mode:
                return json.loads(content)
            return content
        except Exception as exc:
            if attempt == retries - 1:
                raise OpenRouterError(str(exc))
            time.sleep(delay)
            delay *= 2
    raise OpenRouterError("Failed to get response from OpenRouter")