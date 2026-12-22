"""SecureTrust local teaching application. All cryptography uses established libraries."""
import os, io, json, secrets, hashlib, base64, uuid, time
import threading
from datetime import datetime, timezone
from functools import wraps
from pathlib import Path
from flask import Flask, request, jsonify, session, send_file, abort, has_request_context
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives import serialization
from cryptography.exceptions import InvalidSignature, InvalidTag
import pyotp, pymupdf as fitz, qrcode

db = SQLAlchemy()
ph = PasswordHasher()
def canonical(value): return json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode()
def digest(value): return hashlib.sha256(value).hexdigest()
def now(): return int(time.time())
def uid(): return str(uuid.uuid4())

class Institution(db.Model):
    id = db.Column(db.String, primary_key=True, default=uid)
    name = db.Column(db.String, nullable=False)
class User(db.Model):
    id = db.Column(db.String, primary_key=True, default=uid)
    email = db.Column(db.String, unique=True, nullable=False)
    name = db.Column(db.String, nullable=False)
    password = db.Column(db.String, nullable=False)
    role = db.Column(db.String, nullable=False)
    institution = db.Column(db.String, db.ForeignKey('institution.id'), nullable=False)
    totp = db.Column(db.LargeBinary)
    enrolled = db.Column(db.Boolean, default=False)
    last_step = db.Column(db.Integer, default=0)
class SigningKey(db.Model):
    id = db.Column(db.String, primary_key=True, default=uid)
    institution = db.Column(db.String, db.ForeignKey('institution.id'), nullable=False)
    private = db.Column(db.LargeBinary, nullable=False)
    public = db.Column(db.LargeBinary, nullable=False)
    status = db.Column(db.String, default='active')
class Document(db.Model):
    id = db.Column(db.String, primary_key=True)
    reference = db.Column(db.String, unique=True, nullable=False)
    institution = db.Column(db.String, db.ForeignKey('institution.id'), nullable=False)
    owner = db.Column(db.String, db.ForeignKey('user.id'), nullable=False)
    title = db.Column(db.String, nullable=False)
    kind = db.Column(db.String, nullable=False)
    payload = db.Column(db.JSON, nullable=False)
    signature = db.Column(db.LargeBinary, nullable=False)
    key_id = db.Column(db.String, db.ForeignKey('signing_key.id'), nullable=False)
    encrypted = db.Column(db.LargeBinary, nullable=False)
    wrapped = db.Column(db.LargeBinary, nullable=False)
    revoked = db.Column(db.Boolean, default=False)
    reason = db.Column(db.String)
class Share(db.Model):
    id = db.Column(db.String, primary_key=True, default=uid)
    document = db.Column(db.String, db.ForeignKey('document.id'), nullable=False)
    token_hash = db.Column(db.String, unique=True, nullable=False)
    expires = db.Column(db.Integer, nullable=False)
    maximum = db.Column(db.Integer, nullable=False)
    uses = db.Column(db.Integer, default=0)
    download = db.Column(db.Boolean, default=False)
    revoked = db.Column(db.Boolean, default=False)
class Event(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    institution = db.Column(db.String)
    body = db.Column(db.JSON, nullable=False)
    previous = db.Column(db.String, nullable=False)
    hash = db.Column(db.String, nullable=False)

def create_app(config=None):
    cloud=os.getenv('VERCEL')=='1'
    if cloud:
        required=['DATABASE_URL','REDIS_URL','SESSION_SECRET','MASTER_KEY','AUDIT_SIGNING_KEY']
        missing=[key for key in required if not os.getenv(key)]
        if missing: raise RuntimeError('Missing deployment configuration: '+', '.join(missing))
        if not os.environ['DATABASE_URL'].startswith(('postgres://','postgresql://','postgresql+psycopg://')):
            raise RuntimeError('Vercel requires a persistent PostgreSQL DATABASE_URL, not local SQLite.')
    instance=os.getenv('SECURETRUST_INSTANCE_PATH') or ('/tmp/securetrust' if cloud else None)
    app = Flask(__name__,**({'instance_path':instance} if instance else {}))
    Path(app.instance_path).mkdir(exist_ok=True)
    def local_secret(name, length=32):
        if name=='audit.key' and os.getenv('AUDIT_SIGNING_KEY'):
            key=base64.b64decode(os.environ['AUDIT_SIGNING_KEY'],validate=True)
            if len(key)!=32: raise RuntimeError('AUDIT_SIGNING_KEY must encode exactly 32 bytes.')
            return key
        if cloud: raise RuntimeError('Runtime secrets must be supplied through environment variables.')
        path = Path(app.instance_path) / name
        if not path.exists(): path.write_bytes(secrets.token_bytes(length))
        return path.read_bytes()
    database=os.getenv('DATABASE_URL','sqlite:///securetrust.db')
    for prefix in ('postgres://','postgresql://'):
        if database.startswith(prefix): database='postgresql+psycopg://'+database[len(prefix):]
    app.config.update(SECRET_KEY=os.getenv('SESSION_SECRET') or local_secret('session.key'), SQLALCHEMY_DATABASE_URI=database, MAX_CONTENT_LENGTH=(4 if cloud else 12)*1024*1024, SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE='Lax', SESSION_COOKIE_SECURE=cloud or os.getenv('HTTPS')=='1', PERMANENT_SESSION_LIFETIME=1800, SQLALCHEMY_ENGINE_OPTIONS={'pool_pre_ping':True})
    if config: app.config.update(config)
    master = base64.b64decode(os.environ['MASTER_KEY']) if os.getenv('MASTER_KEY') else local_secret('master.key')
    if len(master)!=32: raise RuntimeError('MASTER_KEY must encode exactly 32 bytes.')
    aead = AESGCM(master)
    def seal(data, aad=b''):
        n=secrets.token_bytes(12); return n+aead.encrypt(n,data,aad)
    def unseal(data, aad=b''): return aead.decrypt(data[:12],data[12:],aad)
    db.init_app(app); Migrate(app,db)
    limiter=Limiter(get_remote_address,app=app,storage_uri=os.getenv('REDIS_URL','memory://'),default_limits=['300 per minute'])
    app.extensions['securetrust_limiter']=limiter
    checkpoint_url=os.getenv('AUDIT_CHECKPOINT_REDIS_URL') or (os.getenv('REDIS_URL') if cloud else None)
    checkpoint_store=None
    if checkpoint_url:
        import redis
        checkpoint_store=redis.Redis.from_url(checkpoint_url,decode_responses=True,socket_timeout=10)
    namespace=os.getenv('AUDIT_NAMESPACE','securetrust')
    checkpoint_name=namespace+':audit:checkpoint'
    local_lock=threading.RLock()
    def audit_lock():
        return checkpoint_store.lock(namespace+':audit:lock',timeout=120,blocking_timeout=15) if checkpoint_store else local_lock
    def write_checkpoint(value):
        if checkpoint_store:
            checkpoint_store.set(checkpoint_name,json.dumps(value))
        else:
            destination=Path(app.instance_path)/'checkpoint.json'
            temporary=destination.with_suffix('.tmp')
            temporary.write_text(json.dumps(value)); temporary.replace(destination)
    def read_checkpoint():
        if checkpoint_store:
            value=checkpoint_store.get(checkpoint_name)
            return json.loads(value) if value else None
        path=Path(app.instance_path)/'checkpoint.json'
        return json.loads(path.read_text()) if path.exists() else None
    def event(kind, target='', outcome='success', institution=None):
        with audit_lock():
            last=db.session.query(Event).order_by(Event.id.desc()).first()
            prev=last.hash if last else '0'*64
            body=dict(timestamp=now(),actor=(session.get('uid','public') if has_request_context() else 'system'),type=kind,target=target,outcome=outcome)
            e=Event(institution=institution,body=body,previous=prev,hash=digest(prev.encode()+canonical(body)))
            db.session.add(e); db.session.commit()
            # A separately stored signed checkpoint detects database-only rewrites.
            checkpoint={'id':e.id,'hash':e.hash}
            key=Ed25519PrivateKey.from_private_bytes(local_secret('audit.key'))
            checkpoint['signature']=base64.b64encode(key.sign(canonical(checkpoint))).decode()
            write_checkpoint(checkpoint)
    def current(): return db.session.get(User,session.get('uid')) if session.get('uid') else None
    def auth(roles=None):
        def decorator(fn):
            @wraps(fn)
            def wrapped(*args,**kwargs):
                u=current()
                if not u: abort(401)
                if roles and u.role not in roles: abort(403)
                return fn(u,*args,**kwargs)
            return wrapped
        return decorator
    def allowed(u,d):
        if d.institution!=u.institution or (u.role=='student' and d.owner!=u.id): abort(403)
    def doc_json(d):
        return dict(id=d.id,reference=d.reference,title=d.title,kind=d.kind,status='revoked' if d.revoked else 'expired' if d.payload.get('expires') and d.payload['expires']<now() else 'active',issued=d.payload['issued'],expires=d.payload.get('expires'),fingerprint=d.payload['sha256'],key_id=d.key_id)
    def pdf_bytes():
        f=request.files.get('file')
        if not f or f.mimetype!='application/pdf': abort(400,description='Choose a PDF document.')
        data=f.read()
        if not data.startswith(b'%PDF-'): abort(400,description='Invalid PDF header.')
        try:
            with fitz.open(stream=data,filetype='pdf') as pdf:
                if pdf.is_encrypted or len(pdf)<1: abort(400)
        except Exception: abort(400,description='PDF could not be read.')
        return data
    def issue(u,data,title,kind,owner,expires=None):
        k=SigningKey.query.filter_by(institution=u.institution,status='active').first()
        if not k: abort(409,description='No active signing key.')
        ident=uid(); payload=dict(version=1,id=ident,institution=u.institution,type=kind,sha256=digest(data),issued=now(),expires=expires,key=k.id)
        private=Ed25519PrivateKey.from_private_bytes(unseal(k.private,k.id.encode()))
        dek=AESGCM.generate_key(bit_length=256); nonce=secrets.token_bytes(12)
        d=Document(id=ident,reference='ST-'+secrets.token_hex(6).upper(),institution=u.institution,owner=owner,title=title,kind=kind,payload=payload,signature=private.sign(canonical(payload)),key_id=k.id,encrypted=nonce+AESGCM(dek).encrypt(nonce,data,ident.encode()),wrapped=seal(dek,ident.encode()))
        db.session.add(d); db.session.commit(); event('document.issued',ident,institution=u.institution); return d
    def decrypt(d):
        dek=unseal(d.wrapped,d.id.encode()); return AESGCM(dek).decrypt(d.encrypted[:12],d.encrypted[12:],d.id.encode())
    def verify(d,candidate=None):
        if not d: return dict(status='Unknown Document',checks=[])
        k=db.session.get(SigningKey,d.key_id)
        signature=True
        try:
            from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
            Ed25519PublicKey.from_public_bytes(k.public).verify(d.signature,canonical(d.payload))
        except (InvalidSignature,ValueError): signature=False
        checks=[dict(name='Institutional signature',passed=signature),dict(name='Trusted signing key',passed=k.status!='compromised'),dict(name='Not revoked',passed=not d.revoked),dict(name='Within validity period',passed=not d.payload.get('expires') or d.payload['expires']>now()),dict(name='File integrity',passed=digest(candidate)==d.payload['sha256'] if candidate is not None else None)]
        status='Authentic and Active' if candidate is not None else 'Record Verified — File Not Checked'
        for index,label in [(4,'Document Modified'),(3,'Expired'),(2,'Revoked'),(1,'Untrusted Signing Key'),(0,'Invalid Signature')]:
            if checks[index]['passed'] is False: status=label
        return dict(status=status,reference=d.reference,institution=db.session.get(Institution,d.institution).name,kind=d.kind,checks=checks)
    @app.before_request
    def csrf():
        if request.method in ('POST','PUT','DELETE','PATCH') and request.path.startswith('/api/'):
            token=request.headers.get('X-CSRF-Token','')
            if not session.get('csrf') or not secrets.compare_digest(token,session['csrf']): abort(403,description='Refresh this page and try again.')
    @app.after_request
    def headers(response):
        response.headers.update({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; frame-ancestors 'none'"})
        return response
    @app.errorhandler(400)
    @app.errorhandler(401)
    @app.errorhandler(403)
    @app.errorhandler(404)
    @app.errorhandler(409)
    @app.errorhandler(413)
    @app.errorhandler(429)
    def error(e): return jsonify(error=e.description),e.code
    @app.get('/api/session')
    def get_session():
        if 'csrf' not in session: session['csrf']=secrets.token_urlsafe(32)
        u=current(); return jsonify(csrf=session['csrf'],upload_limit_mb=app.config['MAX_CONTENT_LENGTH']//(1024*1024),user=dict(id=u.id,name=u.name,email=u.email,role=u.role,institution=db.session.get(Institution,u.institution).name) if u else None)
    @app.get('/api/health')
    def health():
        try:
            db.session.execute(db.text('SELECT 1'))
            if checkpoint_store: checkpoint_store.ping()
            return jsonify(status='ok')
        except Exception:
            db.session.rollback(); return jsonify(status='unavailable'),503
    @app.post('/api/login')
    @limiter.limit('5 per minute')
    def login():
        data=request.get_json(); identifier=str(data.get('email','')).strip().lower()
        if '@' not in identifier: identifier += '@accounts.securetrust.local'
        u=User.query.filter_by(email=identifier).first()
        try: valid=ph.verify(u.password if u else ph.hash('dummy-password'),data.get('password','')) and u is not None
        except VerificationError: valid=False
        if not valid:
            event('authentication.failed',outcome='blocked'); abort(401,description='Email or password is incorrect.')
        if u.role!='student':
            if not u.enrolled:
                session['enroll']=u.id
                secret=unseal(u.totp,u.id.encode()).decode()
                return jsonify(enrollment=True,uri=pyotp.TOTP(secret).provisioning_uri(u.email,issuer_name='SecureTrust'),secret=secret)
            step=now()//30
            if not pyotp.TOTP(unseal(u.totp,u.id.encode()).decode()).verify(data.get('code','')) or step<=u.last_step:
                abort(401,description='Enter a fresh authenticator code.')
            u.last_step=step
        if ph.check_needs_rehash(u.password): u.password=ph.hash(data['password'])
        session.clear(); session['uid']=u.id; session['csrf']=secrets.token_urlsafe(32); session.permanent=True
        db.session.commit(); event('authentication.success',institution=u.institution)
        return jsonify(ok=True)
    @app.post('/api/signup')
    @limiter.limit('5 per minute')
    def signup():
        import re
        from sqlalchemy.exc import IntegrityError
        data=request.get_json() or {}
        name=str(data.get('name','')).strip(); username=str(data.get('username','')).strip().lower(); password=str(data.get('password',''))
        if not 2<=len(name)<=80: abort(400,description='Enter your name (2–80 characters).')
        if not re.fullmatch(r'[a-z0-9_]{3,32}',username): abort(400,description='Use 3–32 letters, numbers or underscores for your username.')
        if not 12<=len(password)<=128: abort(400,description='Use a password with 12–128 characters.')
        institution=Institution.query.order_by(Institution.id).first()
        if not institution: abort(409,description='The workspace is not ready. Ask the administrator to initialize it.')
        user=User(name=name,email=username+'@accounts.securetrust.local',password=ph.hash(password),role='student',institution=institution.id)
        db.session.add(user)
        try: db.session.commit()
        except IntegrityError:
            db.session.rollback(); abort(409,description='That username is already taken.')
        session.clear(); session['uid']=user.id; session['csrf']=secrets.token_urlsafe(32); session.permanent=True
        event('account.created',user.id,institution=user.institution)
        return jsonify(ok=True),201
    @app.post('/api/enroll')
    @limiter.limit('5 per minute')
    def enroll():
        u=db.session.get(User,session.get('enroll'))
        if not u or not pyotp.TOTP(unseal(u.totp,u.id.encode()).decode()).verify(request.json.get('code','')): abort(401,description='Authenticator code is incorrect.')
        u.enrolled=True; u.last_step=now()//30; db.session.commit(); session.clear(); session['uid']=u.id; session['csrf']=secrets.token_urlsafe(32); session.permanent=True
        event('authentication.enrolled',institution=u.institution); return jsonify(ok=True)
    @app.post('/api/logout')
    def logout(): session.clear(); return jsonify(ok=True)
    @app.get('/api/documents')
    @auth()
    def documents(u):
        q=Document.query.filter_by(institution=u.institution)
        if u.role=='student': q=q.filter_by(owner=u.id)
        return jsonify([doc_json(d) for d in q.all()])
    @app.get('/api/recipients')
    @auth(['admin','issuer'])
    def recipients(u):
        students=User.query.filter_by(institution=u.institution,role='student').order_by(User.name).all()
        return jsonify([dict(id=s.id,name=s.name,account=s.email) for s in students])
    @app.post('/api/documents')
    @auth(['admin','issuer'])
    def upload(u):
        data=pdf_bytes()
        account=str(request.form.get('owner','')).strip().lower()
        if account and '@' not in account: account += '@accounts.securetrust.local'
        owner=User.query.filter_by(email=account,institution=u.institution).first()
        if not owner: abort(400,description='Select an existing recipient from your institution. Reopen the upload form to refresh the student list.')
        title=request.form.get('title','').strip()[:150]
        if not title: abort(400,description='Document title is required.')
        expires=request.form.get('expires')
        try: expires=int(datetime.fromisoformat(expires).replace(tzinfo=timezone.utc).timestamp()) if expires else None
        except ValueError: abort(400)
        return jsonify(doc_json(issue(u,data,title,request.form.get('kind','Transcript')[:60],owner.id,expires))),201
    @app.get('/api/documents/<ident>/download')
    @auth()
    def download(u,ident):
        d=db.get_or_404(Document,ident); allowed(u,d); event('document.downloaded',ident,institution=u.institution)
        return send_file(io.BytesIO(decrypt(d)),mimetype='application/pdf',as_attachment=True,download_name=d.reference+'.pdf')
    @app.get('/api/documents/<ident>/qr')
    @auth()
    def qr(u,ident):
        d=db.get_or_404(Document,ident); allowed(u,d); output=io.BytesIO(); qrcode.make(os.getenv('PUBLIC_ORIGIN','http://localhost:5173')+'/verify?ref='+d.reference).save(output,format='PNG'); output.seek(0)
        return send_file(output,mimetype='image/png')
    @app.post('/api/documents/<ident>/revoke')
    @auth(['admin','issuer'])
    def revoke(u,ident):
        d=db.get_or_404(Document,ident); allowed(u,d); reason=str(request.json.get('reason','')).strip()
        if len(reason)<5: abort(400,description='Provide a revocation reason of at least five characters.')
        d.revoked=True; d.reason=reason[:500]; db.session.commit(); event('document.revoked',ident,institution=u.institution); return jsonify(ok=True)
    @app.post('/api/verify')
    @limiter.limit('20 per minute')
    def verification():
        data=request.form if request.content_type and 'multipart' in request.content_type else request.json
        d=Document.query.filter_by(reference=data.get('reference','').strip().upper()).first()
        result=verify(d,pdf_bytes() if request.files.get('file') else None)
        event('verification',d.id if d else '',result['status'],d.institution if d else None); return jsonify(result)
    @app.post('/api/documents/<ident>/compare')
    @auth()
    def compare(u,ident):
        import difflib
        d=db.get_or_404(Document,ident); allowed(u,d); candidate=pdf_bytes()
        def text(raw):
            with fitz.open(stream=raw,filetype='pdf') as pdf: return '\n'.join(p.get_text() for p in pdf).splitlines()
        return jsonify(integrity=digest(candidate)==d.payload['sha256'],diff=list(difflib.unified_diff(text(decrypt(d)),text(candidate),fromfile='original',tofile='candidate')))
    @app.post('/api/documents/<ident>/shares')
    @auth()
    def share(u,ident):
        d=db.get_or_404(Document,ident); allowed(u,d); data=request.json; token=secrets.token_urlsafe(32)
        try: hours=int(data.get('hours',24)); maximum=int(data.get('maximum',1))
        except (ValueError,TypeError): abort(400)
        if not 1<=hours<=168 or not 1<=maximum<=100: abort(400)
        s=Share(document=ident,token_hash=digest(token.encode()),expires=now()+hours*3600,maximum=maximum,download=bool(data.get('download',False)))
        db.session.add(s); db.session.commit(); event('share.created',s.id,institution=u.institution)
        return jsonify(id=s.id,token=token,expires=s.expires)
    @app.get('/api/shares')
    @auth()
    def shares(u):
        records=Share.query.join(Document,Share.document==Document.id).filter(Document.institution==u.institution)
        if u.role=='student': records=records.filter(Document.owner==u.id)
        return jsonify([dict(id=s.id,title=db.session.get(Document,s.document).title,expires=s.expires,uses=s.uses,maximum=s.maximum,revoked=s.revoked,download=s.download) for s in records.all()])
    @app.post('/api/shares/<ident>/revoke')
    @auth()
    def revoke_share(u,ident):
        s=db.get_or_404(Share,ident); d=db.session.get(Document,s.document); allowed(u,d); s.revoked=True; db.session.commit(); event('share.revoked',ident,institution=u.institution); return jsonify(ok=True)
    @app.post('/api/access')
    @limiter.limit('10 per minute')
    def access():
        token=request.json.get('token',''); s=Share.query.filter_by(token_hash=digest(token.encode())).first()
        if not s: abort(404)
        changed=db.session.query(Share).filter(Share.id==s.id,Share.revoked==False,Share.expires>now(),Share.uses<Share.maximum).update({Share.uses:Share.uses+1})
        if not changed: db.session.rollback(); abort(403,description='This link has expired, been revoked, or reached its access limit.')
        db.session.commit(); d=db.session.get(Document,s.document); result=verify(d)
        event('share.accessed',s.id,institution=d.institution)
        if s.download and result['status']=='Record Verified — File Not Checked': return send_file(io.BytesIO(decrypt(d)),mimetype='application/pdf',as_attachment=True,download_name='credential.pdf')
        return jsonify(result)
    @app.get('/api/events')
    @auth(['admin','issuer'])
    def events(u): return jsonify([dict(id=e.id,**e.body,hash=e.hash) for e in Event.query.filter_by(institution=u.institution).order_by(Event.id.desc()).limit(100)])
    @app.get('/api/audit')
    @auth(['admin'])
    def audit(u):
        previous='0'*64; valid=True; rows=Event.query.order_by(Event.id).all()
        for e in rows:
            if e.previous!=previous or e.hash!=digest(previous.encode()+canonical(e.body)): valid=False; break
            previous=e.hash
        checkpoint=read_checkpoint()
        checkpoint_valid=not rows and checkpoint is None
        if checkpoint is not None:
            sig=base64.b64decode(checkpoint.pop('signature'))
            try:
                Ed25519PrivateKey.from_private_bytes(local_secret('audit.key')).public_key().verify(sig,canonical(checkpoint))
                checkpoint_valid=bool(rows) and checkpoint=={'id':rows[-1].id,'hash':rows[-1].hash}
            except InvalidSignature: checkpoint_valid=False
        return jsonify(valid=valid and checkpoint_valid,chain=valid,checkpoint=checkpoint_valid,events=len(rows))
    @app.get('/api/keys')
    @auth(['admin','issuer'])
    def keys(u): return jsonify([dict(id=k.id,status=k.status,public=base64.b64encode(k.public).decode()) for k in SigningKey.query.filter_by(institution=u.institution)])
    def new_key(institution):
        private=Ed25519PrivateKey.generate(); ident=uid()
        key=SigningKey(id=ident,institution=institution,private=seal(private.private_bytes_raw(),ident.encode()),public=private.public_key().public_bytes_raw())
        db.session.add(key); return key
    @app.post('/api/keys/rotate')
    @auth(['admin'])
    def rotate(u):
        try: ph.verify(u.password,request.json.get('password',''))
        except VerificationError: abort(401)
        for k in SigningKey.query.filter_by(institution=u.institution,status='active'): k.status='retired'
        key=new_key(u.institution); db.session.commit(); event('key.rotated',key.id,institution=u.institution); return jsonify(ok=True)
    @app.post('/api/lab')
    @auth()
    @limiter.limit('10 per minute')
    def lab(u):
        # Functional correctness checks on disposable synthetic data, never real records.
        start=time.perf_counter(); mode=request.json.get('experiment','integrity'); details={}; passed=False
        if mode=='integrity':
            original=b'SYNTHETIC TRANSCRIPT | CGPA 3.50'; candidate=('SYNTHETIC TRANSCRIPT | CGPA '+str(request.json.get('value','3.90'))[:20]).encode()
            details=dict(original=digest(original),candidate=digest(candidate),match=digest(original)==digest(candidate)); passed=not details['match']
        elif mode=='signature':
            key=Ed25519PrivateKey.generate(); payload=b'synthetic issuance'; sig=key.sign(payload)
            key.public_key().verify(sig,payload)
            try: key.public_key().verify(sig,b'changed synthetic issuance')
            except InvalidSignature: passed=True
            details=dict(original='Signature verified',modified='Rejected by Ed25519' if passed else 'Unexpected acceptance')
        elif mode=='encryption':
            key=AESGCM.generate_key(256); nonce=secrets.token_bytes(12); cipher=AESGCM(key).encrypt(nonce,b'SYNTHETIC DOCUMENT',b'lab')
            correct=AESGCM(key).decrypt(nonce,cipher,b'lab')==b'SYNTHETIC DOCUMENT'
            try: AESGCM(key).decrypt(nonce,cipher[:-1]+bytes([cipher[-1]^1]),b'lab')
            except InvalidTag: passed=correct
            details=dict(ciphertext=cipher.hex(),authorized_decryption=correct,modified_ciphertext_rejected=passed)
        elif mode=='password':
            one=ph.hash('Synthetic-password-only'); two=ph.hash('Synthetic-password-only'); passed=one!=two and ph.verify(one,'Synthetic-password-only'); details=dict(first=one,second=two,unique_salts=passed)
        elif mode=='mfa':
            totp=pyotp.TOTP(pyotp.random_base32()); rejected=not totp.verify('invalid'); passed=rejected; details=dict(password='Correct synthetic password',second_factor='Invalid',access='Blocked' if rejected else 'Allowed')
        elif mode=='audit':
            body={'event':'synthetic.issued'}; h=digest(b'0'+canonical(body)); body['event']='synthetic.changed'; passed=h!=digest(b'0'+canonical(body)); details=dict(modification_detected=passed,stored=h,recomputed=digest(b'0'+canonical(body)))
        else: abort(400)
        event('lab.'+mode,outcome='passed' if passed else 'failed',institution=u.institution)
        return jsonify(experiment=mode,passed=passed,synthetic=True,elapsed_ms=round((time.perf_counter()-start)*1000,2),evidence=details)
    @app.cli.command('seed')
    def seed():
        db.create_all()
        if User.query.first(): print('Already seeded.'); return
        password=os.environ.get('DEMO_PASSWORD') or secrets.token_urlsafe(16)
        inst=Institution(name='Northbridge University'); db.session.add(inst); db.session.flush(); new_key(inst.id)
        users=[]
        for email,name,role in [('admin@securetrust.local','Alex Morgan','admin'),('issuer@securetrust.local','Sam Rivera','issuer'),('student@securetrust.local','Jamie Chen','student')]:
            ident=uid(); u=User(id=ident,email=email,name=name,role=role,institution=inst.id,password=ph.hash(password),totp=seal(pyotp.random_base32().encode(),ident.encode())); db.session.add(u); users.append(u)
        db.session.commit()
        for title,kind in [('Academic transcript · Fall 2026','Transcript'),('Bachelor of Computer Science','Degree'),('Enrollment confirmation','Letter')]:
            pdf=fitz.open(); page=pdf.new_page(); page.insert_text((70,90),'NORTHBRIDGE UNIVERSITY',fontsize=22); page.insert_text((70,145),title,fontsize=16); page.insert_text((70,200),'SYNTHETIC DEMONSTRATION DOCUMENT\nJamie Chen\nStudent ID: DEMO-2026\nCGPA: 3.50\nIssued for the SecureTrust semester project.',fontsize=12)
            issue(users[0],pdf.tobytes(),title,kind,users[2].id)
        print('Demo accounts created. Password for all demo accounts: '+password)
        print('Admin and issuer enroll an authenticator on first login. Student has no required MFA.')
    return app

if __name__=='__main__': create_app().run(host='127.0.0.1',port=int(os.getenv('PORT','5001')))
