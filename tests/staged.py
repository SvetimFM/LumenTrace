"""Use the production module identity for the imports in test fixtures.

A bare path and a revisioned path are two distinct ES modules. Importing
both duplicates the scene registries (including portrait and lens data).
Only rewrite test imports. Leave every production byte unchanged.
"""
import re

def imports(source, text):
    match = re.search(r'camera\.js(\?v=[0-9a-f]{12})', (source/'index.html').read_text())
    revision = match[1] if match else ''
    def module(m):
        quote, name = m.groups()
        if not (source/name).is_file():
            return m[0]
        return quote + (source/name).as_posix() + revision + quote
    return re.sub(r"""(['"])(?:\.\./dist/|\./)([\w-]+\.js)\1""", module, text)
