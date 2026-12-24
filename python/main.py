import re
from importlib.metadata import version

import uvicorn
from levelup_core.api import app

if __name__ == "__main__":
    starlette_version = version("starlette")
    match = re.match(r"^(\d+)\.(\d+)\.(\d+)", starlette_version)
    if not match or tuple(map(int, match.groups())) < (1, 0, 1):
        raise RuntimeError(
            f"Starlette {starlette_version} is not supported. Install the patched dependencies from python/pyproject.toml."
        )
    uvicorn.run(app, host="127.0.0.1", port=8000)
