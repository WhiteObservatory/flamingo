"""Exact linear equations over Q. Never pass student input to eval or sympify."""
import ast
import json
import re
from django.http import JsonResponse
from django.views.decorators.http import require_POST
from sympy import Integer, Symbol

X = Symbol("x")


def expression(raw):
    raw = raw.strip().lower().translate(str.maketrans("х×·−÷", "x**-/"))
    if not re.fullmatch(r"[0-9x ()+*/\-]{1,80}", raw) or "**" in raw or "//" in raw:
        raise ValueError
    raw = re.sub(r"(?<=[0-9)])(?=[x(])", "*", raw)
    tree = ast.parse(raw, mode="eval")
    if len(list(ast.walk(tree))) > 65:
        raise ValueError

    def read(n):
        if isinstance(n, ast.Constant) and type(n.value) is int and n.value <= 1000000:
            return Integer(n.value)
        if isinstance(n, ast.Name) and n.id == "x":
            return X
        if isinstance(n, ast.UnaryOp):
            return -read(n.operand) if isinstance(n.op, ast.USub) else read(n.operand)
        if isinstance(n, ast.BinOp):
            a, b = read(n.left), read(n.right)
            if isinstance(n.op, ast.Add):
                return a + b
            if isinstance(n.op, ast.Sub):
                return a - b
            if isinstance(n.op, ast.Mult) and not (a.has(X) and b.has(X)):
                return (a * b).expand()
            if isinstance(n.op, ast.Div) and not b.has(X) and b != 0:
                return (a / b).expand()
        raise ValueError
    return read(tree.body)


def equation(line):
    a, b = map(expression, line.split("="))
    diff = a - b
    slope = diff.coeff(X)
    if not slope:
        return ("all" if diff == 0 else "none"), a, b
    root = -diff.subs(X, 0) / slope
    if a.subs(X, root) != b.subs(X, root):
        raise ValueError
    return root, a, b


def check(lines):
    if not isinstance(lines, list) or not 1 <= len(lines) <= 12:
        raise ValueError
    for i, line in enumerate(lines, 1):
        try:
            if not isinstance(line, str) or len(line) > 160:
                raise ValueError
            root, a, b = equation(line)
        except (ValueError, SyntaxError):
            return dict(status="unknown", line=i, hint="Запиши линейное равенство с x или дробями. Проверь скобки и знаменатели.")
        if i == 1:
            first = root
            if root == "none" and not re.search("[xх]", line.lower()):
                return dict(status="error", line=i, hint="Левая и правая части разные. Попробуй привести дроби к общему знаменателю.")
        elif root != first:
            hint = ("Множитель перед скобкой относится к каждому слагаемому. Что получилось со вторым?"
                    if re.search(r"\d\s*\(", lines[i-2]) and "(" not in line
                    else "Проверь, одинаково ли ты изменил обе стороны. Множество решений изменилось.")
            return dict(status="error", line=i, hint=hint)
    if first == "all":
        hint = "Равенство верно." if not any(re.search("[xх]", s.lower()) for s in lines) else "Подходит любое x."
    elif first == "none":
        hint = "Уравнение не имеет решений."
    elif re.fullmatch(r"\s*[xх]\s*=.*", line.lower()) and not b.has(X):
        hint = "Решение проверено подстановкой в исходное уравнение."
    else:
        hint = ("Переходы равносильны. " if i > 1 else "Уравнение принято. ") + "Попробуй оставить x отдельно."
    return dict(status="ok", line=i, hint=hint)


@require_POST
def verify(request):
    if request.content_type != "application/json" or int(request.META.get("CONTENT_LENGTH") or 0) > 4096:
        return JsonResponse({"status": "unknown"}, status=400)
    try:
        payload = json.loads(request.body)
        if not isinstance(payload, dict):
            raise ValueError
        lines = payload.get("lines")
        result = check(lines)
        if payload.get("explain") is True and result["status"] == "ok":
            root, a, b = equation(lines[0])
            if root not in ("all", "none"):
                diff = a - b
                slope = diff.coeff(X)
                steps = [lines[0], f"{a} = {b}", f"{slope}*x = {-diff.subs(X, 0)}", f"x = {root}"]
                # Validate the generated equations as displayed, before releasing them.
                if check(steps)["status"] == "ok":
                    result["solution"] = steps
        return JsonResponse(result)
    except (ValueError, RecursionError):
        return JsonResponse({"status": "unknown"}, status=400)
