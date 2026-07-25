#!/usr/bin/env python3
"""Generate a frontend-owned TypeScript contract snapshot from backend Pydantic schemas.

Usage:
  python scripts/generate-backend-contract-manifest.py \
    --schemas ../backend/app \
    --output src/app/developer/contracts/backend-contract.generated.ts

``--schemas`` accepts one or more Python files or directories. Directories are
scanned recursively. The script uses only Python's AST and never imports or
modifies backend code.
"""
from __future__ import annotations

import argparse
import ast
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable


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


def annotation_info(
    node: ast.AST,
    enums: dict[str, list[Any]],
    aliases: dict[str, ast.AST] | None = None,
    stack: tuple[str, ...] = (),
) -> dict[str, Any]:
    if isinstance(node, ast.Constant) and isinstance(node.value, str):
        try:
            return annotation_info(ast.parse(node.value, mode="eval").body, enums, aliases, stack)
        except SyntaxError:
            return {"type": "object", "schema": node.value, "nullable": False}
    if isinstance(node, ast.Name):
        name = node.id
        if aliases and name in aliases and name not in stack:
            return annotation_info(aliases[name], enums, aliases, stack + (name,))
        primitive = {
            "str": "string", "EmailStr": "string", "UUID": "string", "Path": "string",
            "int": "integer", "float": "number", "Decimal": "number", "bool": "boolean",
            "date": "date", "time": "time", "datetime": "datetime", "dict": "object",
            "Any": "unknown", "JsonValue": "unknown",
        }.get(name)
        if primitive:
            return {"type": primitive, "nullable": False}
        if name in enums:
            values = enums[name]
            value_type = "string" if all(isinstance(v, str) for v in values) else "unknown"
            return {"type": value_type, "enum": values, "schema": name, "nullable": False}
        return {"type": "object", "schema": name, "nullable": False}
    if isinstance(node, ast.Subscript):
        base = dotted(node.value).split(".")[-1]
        args = node.slice.elts if isinstance(node.slice, ast.Tuple) else [node.slice]
        if base == "Annotated":
            return annotation_info(args[0], enums, aliases, stack)
        if base == "Optional":
            info = annotation_info(args[0], enums, aliases, stack)
            info["nullable"] = True
            return info
        if base == "Union":
            non_none = [arg for arg in args if dotted(arg) not in {"None", "NoneType"}]
            info = annotation_info(non_none[0], enums, aliases, stack) if non_none else {"type": "unknown", "nullable": True}
            info["nullable"] = len(non_none) != len(args)
            return info
        if base in {"List", "list", "Sequence", "Set", "set", "Tuple", "tuple", "FrozenSet", "frozenset"}:
            item = annotation_info(args[0], enums, aliases, stack) if args else {"type": "unknown", "nullable": False}
            return {"type": "array", "items": item, "nullable": False}
        if base in {"Dict", "dict", "Mapping", "MutableMapping"}:
            return {"type": "object", "nullable": False}
        if base == "Literal":
            values = [literal(arg) for arg in args]
            value_type = "string" if all(isinstance(v, str) for v in values) else "unknown"
            return {"type": value_type, "enum": values, "nullable": False}
    text = ast.unparse(node)
    if "|" in text:
        parts = node.values if isinstance(node, ast.BoolOp) else None
        # PEP 604 unions are represented as nested BinOp(BitOr).
        def flatten_union(value: ast.AST) -> list[ast.AST]:
            if isinstance(value, ast.BinOp) and isinstance(value.op, ast.BitOr):
                return flatten_union(value.left) + flatten_union(value.right)
            return [value]
        union_args = flatten_union(node)
        non_none = [arg for arg in union_args if dotted(arg) not in {"None", "NoneType"}]
        if len(union_args) > 1:
            info = annotation_info(non_none[0], enums, aliases, stack) if non_none else {"type": "unknown", "nullable": True}
            info["nullable"] = len(non_none) != len(union_args)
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


def discover_python_files(inputs: Iterable[str]) -> list[Path]:
    files: set[Path] = set()
    for raw in inputs:
        path = Path(raw).resolve()
        if path.is_dir():
            files.update(item for item in path.rglob("*.py") if "__pycache__" not in item.parts)
        elif path.is_file():
            files.add(path)
        else:
            raise FileNotFoundError(f"Schema input does not exist: {raw}")
    return sorted(files)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--schemas", required=True, nargs="+")
    parser.add_argument("--output", required=True)
    args = parser.parse_args()

    source_paths = discover_python_files(args.schemas)
    trees: list[tuple[Path, ast.Module]] = []
    for path in source_paths:
        try:
            trees.append((path, ast.parse(path.read_text(encoding="utf-8"))))
        except (SyntaxError, UnicodeDecodeError):
            continue

    classes: dict[str, ast.ClassDef] = {}
    class_sources: dict[str, Path] = {}
    for path, tree in trees:
        for node in tree.body:
            if isinstance(node, ast.ClassDef):
                classes[node.name] = node
                class_sources[node.name] = path

    aliases: dict[str, ast.AST] = {}
    for _, tree in trees:
        for item in tree.body:
            if (
                isinstance(item, ast.Assign)
                and len(item.targets) == 1
                and isinstance(item.targets[0], ast.Name)
            ):
                aliases[item.targets[0].id] = item.value
            elif isinstance(item, ast.AnnAssign) and isinstance(item.target, ast.Name):
                aliases[item.target.id] = item.value if item.value is not None else item.annotation

    enums: dict[str, list[Any]] = {}
    for _, tree in trees:
        for item in tree.body:
            if isinstance(item, ast.Assign) and len(item.targets) == 1 and isinstance(item.targets[0], ast.Name) and isinstance(item.value, ast.Subscript):
                if dotted(item.value.value).split(".")[-1] == "Literal":
                    alias_args = item.value.slice.elts if isinstance(item.value.slice, ast.Tuple) else [item.value.slice]
                    enums[item.targets[0].id] = [literal(arg) for arg in alias_args]
    for name, node in classes.items():
        base_names = {dotted(base).split(".")[-1] for base in node.bases}
        if not ({"Enum", "StrEnum", "IntEnum"} & base_names):
            continue
        values: list[Any] = []
        for item in node.body:
            if isinstance(item, ast.Assign) and len(item.targets) == 1 and isinstance(item.targets[0], ast.Name):
                values.append(literal(item.value))
        enums[name] = values

    def is_model(name: str, stack: tuple[str, ...] = ()) -> bool:
        if name in stack or name not in classes:
            return False
        for base in classes[name].bases:
            base_name = dotted(base).split(".")[-1]
            if base_name == "BaseModel":
                return True
            if is_model(base_name, stack + (name,)):
                return True
        return False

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
            if base_name in {"BaseModel", "Enum", "StrEnum", "IntEnum", "str", "object"}:
                continue
            bases.append(base_name)
            fields.update(resolve_class(base_name, stack + (name,)).get("fields", {}))

        for item in node.body:
            if isinstance(item, ast.AnnAssign) and isinstance(item.target, ast.Name):
                field_name = item.target.id
                if field_name in {"model_config"}:
                    continue
                info = annotation_info(item.annotation, enums, aliases)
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
                    info = annotation_info(item.returns, enums, aliases)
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

    schemas = {name: resolve_class(name) for name in sorted(classes) if is_model(name)}
    roots = [Path(raw).resolve() for raw in args.schemas]
    source_label = ", ".join(path.name for path in roots)
    payload = {
        "generatedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "source": source_label,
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
