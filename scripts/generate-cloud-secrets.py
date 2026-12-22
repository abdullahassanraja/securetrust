"""Print fresh deployment secrets locally. Never commit or paste these into chat."""
import base64,secrets
print('SESSION_SECRET='+secrets.token_urlsafe(48))
print('MASTER_KEY='+base64.b64encode(secrets.token_bytes(32)).decode())
print('AUDIT_SIGNING_KEY='+base64.b64encode(secrets.token_bytes(32)).decode())
print('DEMO_PASSWORD='+secrets.token_urlsafe(24))
