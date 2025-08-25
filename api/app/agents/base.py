"""Base class for AI agents.

All concrete agents should derive from this class or provide a similar
interface. The base class defines a `run` method that accepts a task and
context and returns structured output. Agents may optionally validate
their output against a Pydantic schema provided via `schema_model`.
"""

from typing import Any, Dict, List, Optional, Type

from pydantic import BaseModel, ValidationError

from ..services.llm_client import complete, OpenRouterError


class Agent:
    """Generic agent interface."""

    name: str
    model: str
    tools: Optional[List[str]]
    schema_model: Optional[Type[BaseModel]] = None

    def __init__(self, name: str, model: str, tools: Optional[List[str]] = None, schema_model: Optional[Type[BaseModel]] = None) -> None:
        self.name = name
        self.model = model
        self.tools = tools or []
        self.schema_model = schema_model

    async def run(self, task: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute the agent on a given task and context.

        Subclasses should override this method to implement agent-specific
        prompting and result parsing. The base implementation calls the LLM
        client and optionally validates JSON results against `schema_model`.
        """
        messages = self.build_messages(task, context)
        try:
            result = await complete(
                messages=messages,
                model=self.model,
                temperature=context.get("temperature", 0.7),
                max_tokens=context.get("max_tokens", 1024),
                json_mode=bool(self.schema_model),
            )
        except OpenRouterError as exc:
            raise RuntimeError(f"{self.name}: LLM call failed: {exc}") from exc
        if self.schema_model:
            try:
                model_instance = self.schema_model.parse_obj(result)
                return model_instance.dict()
            except ValidationError as exc:
                raise RuntimeError(f"{self.name}: output schema validation failed: {exc}") from exc
        return {"content": result}

    def build_messages(self, task: Dict[str, Any], context: Dict[str, Any]) -> List[Dict[str, str]]:
        """Construct system and user messages for the LLM call.

        By default this method expects `task['prompt']` to contain the user
        message. Override in subclasses for more complex prompt templating.
        """
        system_prompt = context.get("system_prompt", "You are a helpful agent.")
        user_prompt = task.get("prompt", "")
        return [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ]