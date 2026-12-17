import json
import re
from pathlib import Path

import yaml


ROOT = Path(__file__).resolve().parents[2]
SCHEMA_PATH = ROOT / "docs" / "api" / "openapi.yml"
OUTPUT_PATH = ROOT / "docs" / "api" / "postman_collection.json"


def _sample_value(schema):
    if not isinstance(schema, dict):
        return {}
    if "example" in schema:
        return schema["example"]
    schema_type = schema.get("type")
    if schema_type == "object":
        return {
            name: _sample_value(details)
            for name, details in schema.get("properties", {}).items()
            if not details.get("readOnly")
        }
    if schema_type == "array":
        return [_sample_value(schema.get("items", {}))]
    if "enum" in schema:
        return schema["enum"][0]
    if schema_type == "integer":
        return 1
    if schema_type == "number":
        return 1
    if schema_type == "boolean":
        return False
    if schema_type == "string":
        return ""
    return {}


def _resolve_request_body(operation, schema):
    request_body = operation.get("requestBody", {})
    content = request_body.get("content", {})
    json_content = content.get("application/json", {})
    body_schema = json_content.get("schema")
    if body_schema is None:
        return None
    if "$ref" in body_schema:
        ref = body_schema["$ref"].split("/")[-1]
        body_schema = schema.get("components", {}).get("schemas", {}).get(ref, {})
    return _sample_value(body_schema)


def _group_name(path, operation):
    tags = operation.get("tags") or []
    if tags:
        return tags[0]
    if path.startswith("/api/v1/auth/"):
        return "auth"
    if path.startswith("/api/v1/health/"):
        return "health"
    return "api"


def main():
    with SCHEMA_PATH.open("r", encoding="utf-8") as handle:
        schema = yaml.safe_load(handle)

    groups = {}
    missing_summaries = []
    for path, path_item in schema.get("paths", {}).items():
        for method, operation in path_item.items():
            if method.lower() not in ("get", "post", "patch", "put", "delete"):
                continue
            operation = operation if isinstance(operation, dict) else {}
            summary = operation.get("summary")
            if not summary:
                missing_summaries.append(f"{method.upper()} {path}")
            group = _group_name(path, operation)
            groups.setdefault(group, [])

            postman_url = "{{baseUrl}}" + path
            url_variables = []
            for parameter in operation.get("parameters", []):
                name = parameter.get("name")
                if name:
                    postman_url += ""
            # Convert path placeholders to Postman variables.
            postman_url = re.sub(r"{([^}]+)}", r"{{\1}}", postman_url)

            headers = [{"key": "Accept", "value": "application/json"}]
            if path not in ("/api/v1/auth/login/", "/api/v1/auth/refresh/"):
                headers.append(
                    {"key": "Authorization", "value": "Bearer {{accessToken}}"}
                )

            body = _resolve_request_body(operation, schema)
            request = {
                "method": method.upper(),
                "header": headers,
                "url": {"raw": postman_url, "host": ["{{baseUrl}}"], "path": path.strip("/").split("/")},
                "description": summary or f"{method.upper()} {path}",
            }
            if body is not None:
                request["header"].append({"key": "Content-Type", "value": "application/json"})
                request["body"] = {
                    "mode": "raw",
                    "raw": json.dumps(body, indent=2),
                    "options": {"raw": {"language": "json"}},
                }

            item = {
                "name": summary or f"{method.upper()} {path}",
                "request": request,
            }
            if path == "/api/v1/auth/login/":
                item["event"] = [
                    {
                        "listen": "test",
                        "script": {
                            "type": "text/javascript",
                            "exec": [
                                "if (pm.response.code === 200) {",
                                "  const body = pm.response.json();",
                                "  pm.collectionVariables.set('accessToken', body.access);",
                                "  pm.collectionVariables.set('refreshToken', body.refresh);",
                                "}",
                            ],
                        },
                    }
                ]

            groups[group].append(item)

    collection = {
        "info": {
            "name": "SHARK API",
            "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
        },
        "variable": [
            {"key": "baseUrl", "value": "http://127.0.0.1:8000"},
            {"key": "accessToken", "value": ""},
            {"key": "refreshToken", "value": ""},
            {"key": "username", "value": ""},
            {"key": "password", "value": ""},
        ],
        "item": [
            {"name": group.replace("-", " ").title(), "item": items}
            for group, items in sorted(groups.items())
        ],
    }

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT_PATH.open("w", encoding="utf-8") as handle:
        json.dump(collection, handle, indent=2)

    if missing_summaries:
        raise SystemExit(
            "Missing OpenAPI summaries: " + ", ".join(missing_summaries)
        )
    print(
        f"Exported {sum(len(items) for items in groups.values())} "
        f"requests to {OUTPUT_PATH}"
    )


if __name__ == "__main__":
    main()
