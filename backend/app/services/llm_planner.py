import json
import time
from typing import Any
from urllib import error, request


def _build_schema(days: int) -> dict[str, Any]:
    return {
        "type": "object",
        "properties": {
            "destination": {"type": "string", "minLength": 1},
            "pace": {"type": "string", "minLength": 1},
            "dayPlans": {
                "type": "array",
                "minItems": days,
                "maxItems": days,
                "items": {
                    "type": "object",
                    "properties": {
                        "day": {"type": "integer", "minimum": 1, "maximum": days},
                        "title": {"type": "string", "minLength": 1},
                        "activities": {
                            "type": "array",
                            "minItems": 1,
                            "maxItems": 8,
                            "items": {
                                "type": "object",
                                "properties": {
                                    "time": {"type": "string", "minLength": 1},
                                    "name": {"type": "string", "minLength": 1},
                                    "location": {"type": "string", "minLength": 1},
                                },
                                "required": ["time", "name", "location"],
                                "additionalProperties": False,
                            },
                        },
                    },
                    "required": ["day", "title", "activities"],
                    "additionalProperties": False,
                },
            },
            "budgetSummary": {
                "type": "array",
                "minItems": 3,
                "maxItems": 8,
                "items": {
                    "type": "object",
                    "properties": {
                        "name": {"type": "string", "minLength": 1},
                        "value": {"type": "number", "minimum": 0},
                    },
                    "required": ["name", "value"],
                    "additionalProperties": False,
                },
            },
        },
        "required": ["destination", "pace", "dayPlans", "budgetSummary"],
        "additionalProperties": False,
    }


def _extract_output_text(response_payload: dict[str, Any]) -> str:
    output_text = response_payload.get("output_text")
    if isinstance(output_text, str) and output_text.strip():
        return output_text

    output = response_payload.get("output")
    if not isinstance(output, list):
        return ""

    chunks: list[str] = []
    for item in output:
        if not isinstance(item, dict):
            continue
        content = item.get("content")
        if not isinstance(content, list):
            continue
        for block in content:
            if not isinstance(block, dict):
                continue
            if block.get("type") in {"output_text", "text"} and isinstance(block.get("text"), str):
                chunks.append(block["text"])

    return "\n".join(chunks).strip()


def _extract_json_candidate(response_payload: dict[str, Any]) -> Any:
    output_text = response_payload.get("output_text")
    if isinstance(output_text, str) and output_text.strip():
        return output_text.strip()

    output = response_payload.get("output")
    if not isinstance(output, list):
        return ""

    for item in output:
        if not isinstance(item, dict):
            continue
        content = item.get("content")
        if not isinstance(content, list):
            continue
        for block in content:
            if not isinstance(block, dict):
                continue
            if block.get("type") in {"output_json", "json"} and isinstance(block.get("json"), (dict, list)):
                return block["json"]

    return _extract_output_text(response_payload)


def _parse_json_candidate(candidate: Any) -> dict[str, Any]:
    if isinstance(candidate, dict):
        return candidate
    if isinstance(candidate, list):
        raise RuntimeError("Model returned JSON array, expected object.")

    text = str(candidate or "").strip()
    if not text:
        raise RuntimeError("OpenAI returned no text output.")

    attempts: list[str] = [text]
    if text.startswith("```"):
        stripped = text.strip("`")
        if stripped.lower().startswith("json"):
            stripped = stripped[4:]
        attempts.append(stripped.strip())

    first_obj = text.find("{")
    last_obj = text.rfind("}")
    if first_obj != -1 and last_obj != -1 and last_obj > first_obj:
        attempts.append(text[first_obj : last_obj + 1])

    for maybe_json in attempts:
        try:
            parsed = json.loads(maybe_json)
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            continue

    raise RuntimeError(f"Model output is not valid JSON object: {text[:400]}")


def _parse_sse_response_payload(raw: str) -> dict[str, Any]:
    last_response_obj: dict[str, Any] = {}
    for line in raw.splitlines():
        stripped = line.strip()
        if not stripped.startswith("data:"):
            continue
        data_text = stripped[5:].strip()
        if not data_text or data_text == "[DONE]":
            continue
        try:
            event_payload = json.loads(data_text)
        except json.JSONDecodeError:
            continue

        if isinstance(event_payload, dict):
            if isinstance(event_payload.get("response"), dict):
                last_response_obj = event_payload["response"]
            elif event_payload.get("type") == "response.completed" and isinstance(
                event_payload.get("response"), dict
            ):
                return event_payload["response"]

    if last_response_obj:
        return last_response_obj
    raise RuntimeError(f"OpenAI SSE stream did not include a response payload: {raw[:400]}")


def request_structured_plan(
    *,
    api_key: str,
    model: str,
    base_url: str,
    responses_path: str,
    reasoning_effort: str,
    disable_response_storage: bool,
    timeout_sec: int,
    max_retries: int,
    retry_backoff_sec: float,
    destination: str,
    start_date: str,
    days: int,
    budget: int,
    pace: str,
) -> dict[str, Any]:
    schema = _build_schema(days)
    prompt = (
        "Create a realistic travel itinerary as JSON only.\n"
        f"Destination: {destination}\n"
        f"Start date: {start_date}\n"
        f"Total days: {days}\n"
        f"Budget total: {budget}\n"
        f"Pace: {pace}\n\n"
        "Constraints:\n"
        f"- dayPlans must contain exactly {days} days.\n"
        "- Every day must include 3 to 6 activities.\n"
        "- Use concise activity names and practical locations.\n"
        "- Keep budgetSummary values non-negative and roughly aligned with budget total.\n"
    )

    payload = {
        "model": model,
        "store": not disable_response_storage,
        "instructions": (
            "You are a senior travel planner. Return valid JSON that matches the provided JSON schema. "
            "Do not wrap JSON in markdown."
        ),
        "input": prompt,
        "text": {
            "format": {
                "type": "json_schema",
                "name": "travel_plan",
                "strict": True,
                "schema": schema,
            }
        },
    }
    if reasoning_effort:
        payload["reasoning"] = {"effort": reasoning_effort}

    endpoint = f"{base_url.rstrip('/')}/{responses_path.lstrip('/')}"
    raw = ""
    attempts = max(max_retries, 0) + 1
    for attempt_idx in range(attempts):
        req = request.Request(
            endpoint,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        try:
            with request.urlopen(req, timeout=max(timeout_sec, 5)) as resp:
                raw = resp.read().decode("utf-8")
                break
        except error.HTTPError as exc:
            details = exc.read().decode("utf-8", errors="replace")
            is_retryable = exc.code in {408, 409, 429, 500, 502, 503, 504}
            if attempt_idx < attempts - 1 and is_retryable:
                sleep_sec = max(retry_backoff_sec, 0.2) * (2 ** attempt_idx)
                time.sleep(sleep_sec)
                continue
            raise RuntimeError(f"OpenAI request failed with status {exc.code}: {details}") from exc
        except Exception as exc:  # pragma: no cover
            if attempt_idx < attempts - 1:
                sleep_sec = max(retry_backoff_sec, 0.2) * (2 ** attempt_idx)
                time.sleep(sleep_sec)
                continue
            raise RuntimeError(f"OpenAI request failed: {exc}") from exc

    if raw.lstrip().startswith("event:"):
        response_payload = _parse_sse_response_payload(raw)
    else:
        try:
            response_payload = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise RuntimeError(f"OpenAI returned non-JSON response: {raw[:400]}") from exc

    candidate = _extract_json_candidate(response_payload)
    return _parse_json_candidate(candidate)
