#!/usr/bin/env python3
"""Generate a frontend-owned TypeScript contract snapshot from backend Pydantic schemas.

Usage:
  python scripts/generate-backend-contract-manifest.py \
    --schemas ../backend/app/models/schemas.py \
    --output src/app/developer/contracts/backend-contract.generated.ts

The script uses only Python's AST and never imports or modifies the backend.
"""
from __future__ import annotations

import argparse
import ast
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SCHEMA_NAMES = {
    "CameraCreate", "CameraUpdate", "CameraResponse", "CameraEffectiveSettings", "CameraHealthCheckRequest",
    "GeneralSettingsBase", "GeneralSettingsUpdate", "GeneralSettingsResponse",
    "RoomCreate", "RoomUpdate", "RoomResponse",
    "BuildingCreate", "BuildingUpdate", "BuildingResponse",
    "SectionCreate", "SectionUpdate", "SectionResponse",
    "PersonnelCreate", "PersonnelUpdate", "SimplePersonnelResponse", "Personnel",
    "UserCreate", "UserLogin", "UserResponse", "PasswordChange", "CreateAdminRequest", "TokenResponse",
    "ShiftCreate", "ShiftUpdate", "ShiftResponse",
    "PersonnelRequestCreate", "PersonnelRequestUpdate", "PersonnelRequestResponse",
    "HolidayCreate", "HolidayUpdate", "HolidayResponse",
    "DetectionLogCreate", "DetectionLogUpdate", "LogSummaryResponse", "DetectionLogResponse",
    "CarPlateBase", "CarPlateCreate", "CarPlateUpdate", "CarPlateResponse",
    "PlateLogBase", "PlateLogCreate", "PlateLogUpdate", "PlateLogResponse",
}


def dotted(node: ast.AST) -> str:
    if isinstance(node, ast.Name):
        return node.id
    if isinstance(node, ast.Attribute):
        return f"{dotted(node.value)}.{node.attr}"
    if isinstance(node, ast.Constant) and isinstance(node.value, str):
        return node.value
    return ast.unparse(node)


def literal(node: ast.AST | None) -> Any:
    if node is None:
        return None
    if isinstance(node, ast.Constant):
        if node.value is Ellipsis:
            return "__required__"
        return node.value
    if isinstance(node, (ast.List, ast.Tuple, ast.Set)):
        return [literal(item) for item in node.elts]
    if isinstance(node, ast.Dict):
        return {str(literal(k)): literal(v) for k, v in zip(node.keys, node.values)}
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
        value = literal(node.operand)
        return -value if isinstance(value, (int, float)) else ast.unparse(node)
    return ast.unparse(node)


def annotation_info(node: ast.AST, enums: dict[str, list[Any]]) -> dict[str, Any]:
    if isinstance(node, ast.Constant) and isinstance(node.value, str):
        return {"type": "object", "schema": node.value, "nullable": False}
    if isinstance(node, ast.Name):
        name = node.id
        primitive = {
            "str": "string", "int": "integer", "float": "number", "bool": "boolean",
            "date": "date", "time": "time", "datetime": "datetime", "dict": "object",
            "Any": "unknown",
        }.get(name)
        if primitive:
            return {"type": primitive, "nullable": False}
        if name in enums:
            return {"type": "string", "enum": enums[name], "schema": name, "nullable": False}
        return {"type": "object", "schema": name, "nullable": False}
    if isinstance(node, ast.Subscript):
        base = dotted(node.value).split(".")[-1]
        args = node.slice.elts if isinstance(node.slice, ast.Tuple) else [node.slice]
        if base in {"Optional"}:
            info = annotation_info(args[0], enums)
            info["nullable"] = True
            return info
        if base in {"Union"}:
            non_none = [arg for arg in args if dotted(arg) not in {"None", "NoneType"}]
            info = annotation_info(non_none[0], enums) if non_none else {"type": "unknown", "nullable": True}
            info["nullable"] = len(non_none) != len(args)
            return info
        if base in {"List", "list", "Sequence"}:
            return {"type": "array", "items": annotation_info(args[0], enums), "nullable": False}
        if base in {"Dict", "dict", "Mapping"}:
            return {"type": "object", "nullable": False}
        if base == "Literal":
            values = [literal(arg) for arg in args]
            value_type = "string" if all(isinstance(v, str) for v in values) else "unknown"
            return {"type": value_type, "enum": values, "nullable": False}
    text = ast.unparse(node)
    if "| None" in text or "None |" in text:
        clean = text.replace("| None", "").replace("None |", "").strip()
        fake = ast.parse(clean, mode="eval").body
        info = annotation_info(fake, enums)
        info["nullable"] = True
        return info
    return {"type": "unknown", "annotation": text, "nullable": False}


def parse_field_value(node: ast.AST | None) -> tuple[Any, dict[str, Any], bool]:
    if node is None:
        return "__missing__", {}, False
    if isinstance(node, ast.Call) and dotted(node.func).endswith("Field"):
        default_node = node.args[0] if node.args else None
        kwargs = {kw.arg: literal(kw.value) for kw in node.keywords if kw.arg}
        if "default" in kwargs:
            default = kwargs.pop("default")
        elif "default_factory" in kwargs:
            default = {"factory": kwargs.pop("default_factory")}
        else:
            default = literal(default_node) if default_node is not None else "__missing__"
        return default, kwargs, True
    return literal(node), {}, True


def decorator_names(node: ast.FunctionDef | ast.AsyncFunctionDef) -> list[str]:
    return [dotted(item.func if isinstance(item, ast.Call) else item) for item in node.decorator_list]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--schemas", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()

    source_path = Path(args.schemas)
    tree = ast.parse(source_path.read_text(encoding="utf-8"))
    classes = {node.name: node for node in tree.body if isinstance(node, ast.ClassDef)}

    enums: dict[str, list[Any]] = {}

    # Resolve top-level Literal aliases such as HolidayType = Literal[...].
    for item in tree.body:
        if not isinstance(item, ast.Assign) or len(item.targets) != 1 or not isinstance(item.targets[0], ast.Name):
            continue
        if not isinstance(item.value, ast.Subscript):
            continue
        if dotted(item.value.value).split(".")[-1] != "Literal":
            continue
        alias_args = item.value.slice.elts if isinstance(item.value.slice, ast.Tuple) else [item.value.slice]
        enums[item.targets[0].id] = [literal(arg) for arg in alias_args]

    for name, node in classes.items():
        base_names = {dotted(base).split(".")[-1] for base in node.bases}
        if "Enum" not in base_names:
            continue
        values: list[Any] = []
        for item in node.body:
            if isinstance(item, ast.Assign) and len(item.targets) == 1 and isinstance(item.targets[0], ast.Name):
                values.append(literal(item.value))
        enums[name] = values

    resolved_cache: dict[str, dict[str, Any]] = {}

    def resolve_class(name: str, stack: tuple[str, ...] = ()) -> dict[str, Any]:
        if name in resolved_cache:
            return resolved_cache[name]
        if name in stack or name not in classes:
            return {"name": name, "fields": {}, "bases": []}
        node = classes[name]
        fields: dict[str, Any] = {}
        bases: list[str] = []
        for base in node.bases:
            base_name = dotted(base).split(".")[-1]
            if base_name in {"BaseModel", "Enum", "str", "object"}:
                continue
            bases.append(base_name)
            fields.update(resolve_class(base_name, stack + (name,)).get("fields", {}))

        for item in node.body:
            if isinstance(item, ast.AnnAssign) and isinstance(item.target, ast.Name):
                field_name = item.target.id
                info = annotation_info(item.annotation, enums)
                default, constraints, has_assignment = parse_field_value(item.value)
                required = not has_assignment or (isinstance(default, str) and default in {"__missing__", "__required__"})
                fields[field_name] = {
                    "name": field_name,
                    **info,
                    "required": required,
                    "default": None if (isinstance(default, str) and default in {"__missing__", "__required__"}) else default,
                    "constraints": constraints,
                    "readOnly": False,
                    "computed": False,
                    "excluded": constraints.get("exclude") is True,
                }
            elif isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef)):
                decorators = decorator_names(item)
                if any(name.endswith("computed_field") for name in decorators) and item.returns:
                    info = annotation_info(item.returns, enums)
                    fields[item.name] = {
                        "name": item.name,
                        **info,
                        "required": True,
                        "default": None,
                        "constraints": {},
                        "readOnly": True,
                        "computed": True,
                        "excluded": False,
                    }
        result = {"name": name, "bases": bases, "fields": fields}
        resolved_cache[name] = result
        return result

    schemas = {name: resolve_class(name) for name in sorted(SCHEMA_NAMES) if name in classes}
    payload = {
        "generatedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "source": source_path.name,
        "schemas": schemas,
        "enums": enums,
    }
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    serialized = json.dumps(payload, ensure_ascii=False, indent=2)
    output.write_text(
        "// AUTO-GENERATED by scripts/generate-backend-contract-manifest.py. Do not edit manually.\n"
        "import type { BackendContractSnapshot } from './types';\n\n"
        f"export const backendContractSnapshot = {serialized} as const satisfies BackendContractSnapshot;\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
