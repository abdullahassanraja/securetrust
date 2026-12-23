"""Vercel's Flask entrypoint: API and SPA share an origin and session cookie."""
from pathlib import Path
from flask import abort, send_from_directory
from backend.app import create_app

app=create_app()
public=Path(__file__).resolve().parent/'public'
shell_directory=Path(__file__).resolve().parent/'backend'/'templates'

@app.get('/')
@app.get('/<path:route>')
def frontend(route=''):
    if route=='api' or route.startswith('api/'): abort(404)
    if route.startswith(('assets/','images/')):
        return send_from_directory(public,route)
    # Explicit routes avoid turning missing API calls/assets into HTML responses.
    if route not in ('','login','signup','verify','share','dashboard','documents','wallet','shares','operations','lab','settings','guide'):
        abort(404)
    # Vercel moves public/ into CDN output; keep the SPA shell in the function.
    if not (shell_directory/'index.html').exists():
        return {'error':'Frontend build missing. Run the Vercel build command.'},503
    return send_from_directory(shell_directory,'index.html')
