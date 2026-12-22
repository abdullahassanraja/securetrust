"""One-time demo initialization. Never print credentials to cloud build logs."""
import os,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
if not os.getenv('DATABASE_URL') or not os.getenv('DEMO_PASSWORD'):
    raise SystemExit('Database initialization requires DATABASE_URL and DEMO_PASSWORD.')
from backend.app import create_app
app=create_app()
result=app.test_cli_runner().invoke(args=['seed'])
if result.exit_code:
    raise SystemExit('Database initialization failed. Check database connectivity and configuration; credentials are omitted from logs.')
print('Database initialized (or existing accounts retained). No passwords logged.')
