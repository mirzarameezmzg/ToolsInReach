"""Build the dependency-free, versioned static UI bundles.

Run from any directory: python scripts/build-shell.py
Bump V and matching HTML/SW references when publishing another bundle version.
"""
from pathlib import Path
V=26
assets=Path(__file__).resolve().parents[1]/'assets'
bundles={
 f'app-shell-v{V}.css':['style.css','directory-v2.css','header-v1.css','home-light-8.css','workbench-v26.css'],
 f'file-shell-v{V}.css':['style.css','header-v1.css','local-file-tools.css','workbench-v26.css'],
 f'app-shell-v{V}.js':['offline-catalog.js','site-config.js','directory-live-9.js','app.js','pwa.js','header-v1.js'],
 f'file-shell-v{V}.js':['app.js','pwa.js','header-v1.js'],
}
for output,inputs in bundles.items():
 js=output.endswith('.js')
 title='/* Generated from '+', '.join(inputs)+('; edit source files and rebuild.' if js else '')+' */\n'
 (assets/output).write_text(title+('\n;\n' if js else '\n').join((assets/f).read_text() for f in inputs))
