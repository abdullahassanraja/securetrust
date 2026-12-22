import io
import pytest
import pymupdf as fitz
from app import create_app, db, User, Institution, SigningKey, Document, Event, ph, uid
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import secrets

@pytest.fixture()
def setup(tmp_path,monkeypatch):
    import app as module
    # Isolate filesystem secrets and checkpoint from the running demonstration.
    original=module.Flask
    def isolated(*args,**kwargs):
        kwargs['instance_path']=str(tmp_path)
        return original(*args,**kwargs)
    monkeypatch.setattr(module,'Flask',isolated)
    app=create_app({'TESTING':True,'SQLALCHEMY_DATABASE_URI':'sqlite://','RATELIMIT_ENABLED':False})
    with app.app_context():
        db.create_all()
        for ident in ['north','south']: db.session.add(Institution(id=ident,name=ident))
        for ident,role,inst in [('issuer','issuer','north'),('student','student','north'),('outsider','issuer','south')]:
            db.session.add(User(id=ident,email=ident+'@test.local',name=ident,password=ph.hash('testing-password'),role=role,institution=inst))
        master=(tmp_path/'master.key').read_bytes(); key=Ed25519PrivateKey.generate(); nonce=secrets.token_bytes(12)
        db.session.add(SigningKey(id='key',institution='north',private=nonce+AESGCM(master).encrypt(nonce,key.private_bytes_raw(),b'key'),public=key.public_key().public_bytes_raw(),status='active')); db.session.commit()
    client=app.test_client()
    return app,client

def login(client,ident):
    with client.session_transaction() as s: s.clear();s['uid']=ident;s['csrf']='test'
    return {'X-CSRF-Token':'test'}
def pdf(text='CGPA 3.50'):
    p=fitz.open();page=p.new_page();page.insert_text((60,60),text);return p.tobytes()
def issue(client):
    h=login(client,'issuer')
    r=client.post('/api/documents',headers=h,data={'title':'Transcript','owner':'student@test.local','kind':'Transcript','file':(io.BytesIO(pdf()),'test.pdf','application/pdf')})
    assert r.status_code==201,r.json
    return r.json

def test_issue_verify_download_and_tamper(setup):
    app,c=setup; d=issue(c); h=login(c,'student')
    original=c.get('/api/documents/'+d['id']+'/download').data
    r=c.post('/api/verify',headers=h,data={'reference':d['reference'],'file':(io.BytesIO(original),'test.pdf','application/pdf')})
    assert r.json['status']=='Authentic and Active'
    r=c.post('/api/verify',headers=h,data={'reference':d['reference'],'file':(io.BytesIO(pdf('CGPA 3.90')),'test.pdf','application/pdf')})
    assert r.json['status']=='Document Modified'
    r=c.post('/api/verify',headers=h,json={'reference':d['reference']})
    assert r.json['status']=='Record Verified — File Not Checked'
    with app.app_context():
        stored=db.session.get(Document,d['id']); assert not stored.encrypted.startswith(b'%PDF-'); assert b'CGPA' not in stored.encrypted

def test_authorization_and_csrf(setup):
    _,c=setup; d=issue(c);h=login(c,'outsider')
    assert c.get('/api/documents/'+d['id']+'/download').status_code==403
    assert c.get('/api/documents').json==[]
    h=login(c,'student')
    assert c.post('/api/documents',headers=h).status_code==403
    assert c.post('/api/logout',json={}).status_code==403
    c.post('/api/logout',headers=h,json={})
    assert c.get('/api/documents').status_code==401

def test_single_use_sharing_and_revocation(setup):
    _,c=setup;d=issue(c);h=login(c,'student')
    r=c.post('/api/documents/'+d['id']+'/shares',headers=h,json={'maximum':1,'hours':1});assert r.status_code==200
    token=r.json['token']
    assert c.post('/api/access',headers=h,json={'token':token}).status_code==200
    assert c.post('/api/access',headers=h,json={'token':token}).status_code==403
    h=login(c,'issuer');assert c.post('/api/documents/'+d['id']+'/revoke',headers=h,json={'reason':'Issued in error'}).status_code==200
    assert c.post('/api/verify',headers=h,json={'reference':d['reference']}).json['status']=='Revoked'

def test_pdf_validation_and_private_comparison(setup):
    _,c=setup;d=issue(c);h=login(c,'issuer')
    r=c.post('/api/documents',headers=h,data={'title':'Invalid','owner':'student@test.local','file':(io.BytesIO(b'fake'),'fake.pdf','application/pdf')})
    assert r.status_code==400
    h=login(c,'student');r=c.post('/api/documents/'+d['id']+'/compare',headers=h,data={'file':(io.BytesIO(pdf('CGPA 4.00')),'test.pdf','application/pdf')})
    assert not r.json['integrity'];assert any('4.00' in line for line in r.json['diff'])

def test_signed_audit_checkpoint_detects_changes(setup):
    app,c=setup;issue(c);h=login(c,'issuer')
    with app.app_context():
        u=db.session.get(User,'issuer');u.role='admin';db.session.commit()
    assert c.get('/api/audit').json['valid']
    with app.app_context():
        e=Event.query.first();e.body={'event':'changed'};db.session.commit()
    assert not c.get('/api/audit').json['valid']

@pytest.mark.parametrize('mode',['integrity','signature','encryption','password','mfa','audit'])
def test_synthetic_lab(setup,mode):
    _,c=setup;h=login(c,'student');r=c.post('/api/lab',headers=h,json={'experiment':mode,'value':'3.90'})
    assert r.json['passed'];assert r.json['synthetic'];assert r.json['evidence']

def test_student_password_login_logout_and_failure(setup):
    _,c=setup
    token=c.get('/api/session').json['csrf'];h={'X-CSRF-Token':token}
    assert c.post('/api/login',headers=h,json={'email':'student@test.local','password':'incorrect'}).status_code==401
    assert c.post('/api/login',headers=h,json={'email':'student@test.local','password':'testing-password'}).status_code==200
    state=c.get('/api/session').json
    assert state['user']['role']=='student';assert state['csrf']!=token
    assert c.post('/api/logout',headers={'X-CSRF-Token':state['csrf']},json={}).status_code==200
    assert c.get('/api/session').json['user'] is None

def test_privileged_enrollment_and_totp_replay(setup,tmp_path):
    import pyotp
    app,c=setup
    master=(tmp_path/'master.key').read_bytes();n=secrets.token_bytes(12);secret=pyotp.random_base32()
    with app.app_context():
        u=db.session.get(User,'issuer');u.totp=n+AESGCM(master).encrypt(n,secret.encode(),b'issuer');db.session.commit()
    state=c.get('/api/session').json;h={'X-CSRF-Token':state['csrf']}
    r=c.post('/api/login',headers=h,json={'email':'issuer@test.local','password':'testing-password'})
    assert r.json['enrollment'];assert c.get('/api/session').json['user'] is None
    assert c.post('/api/enroll',headers=h,json={'code':'invalid'}).status_code==401
    code=pyotp.TOTP(secret).now()
    assert c.post('/api/enroll',headers=h,json={'code':code}).status_code==200
    state=c.get('/api/session').json;assert state['user']['role']=='issuer'
    c.post('/api/logout',headers={'X-CSRF-Token':state['csrf']},json={})
    state=c.get('/api/session').json
    assert c.post('/api/login',headers={'X-CSRF-Token':state['csrf']},json={'email':'issuer@test.local','password':'testing-password','code':code}).status_code==401

def test_simple_signup_and_username_login(setup):
    app,c=setup
    h={'X-CSRF-Token':c.get('/api/session').json['csrf']}
    payload={'name':'New Student','username':'new_student','password':'a-strong-test-password','role':'admin','institution':'south'}
    assert c.post('/api/signup',headers=h,json=payload).status_code==201
    state=c.get('/api/session').json
    assert state['user']['role']=='student'
    with app.app_context():
        user=User.query.filter_by(email='new_student@accounts.securetrust.local').first()
        assert user;assert ph.verify(user.password,payload['password'])
    c.post('/api/logout',headers={'X-CSRF-Token':state['csrf']},json={})
    h={'X-CSRF-Token':c.get('/api/session').json['csrf']}
    assert c.post('/api/login',headers=h,json={'email':'new_student','password':payload['password']}).status_code==200

def test_signup_validation_and_duplicate(setup):
    _,c=setup;h={'X-CSRF-Token':c.get('/api/session').json['csrf']}
    assert c.post('/api/signup',headers=h,json={'name':'Alex','username':'x','password':'short'}).status_code==400
    payload={'name':'Alex','username':'alex','password':'a-strong-test-password'}
    assert c.post('/api/signup',headers=h,json=payload).status_code==201
    h={'X-CSRF-Token':c.get('/api/session').json['csrf']}
    assert c.post('/api/signup',headers=h,json=payload).status_code==409

def test_recipient_picker_is_institution_scoped(setup):
    _,c=setup
    login(c,'issuer'); rows=c.get('/api/recipients').json
    assert [s['account'] for s in rows]==['student@test.local']
    login(c,'outsider');assert c.get('/api/recipients').json==[]
    login(c,'student');assert c.get('/api/recipients').status_code==403

def test_recipient_account_normalization_and_wrong_institution(setup):
    _,c=setup; h=login(c,'issuer')
    fields={'title':'Transcript','owner':'  STUDENT@TEST.LOCAL  ','file':(io.BytesIO(pdf()),'test.pdf','application/pdf')}
    assert c.post('/api/documents',headers=h,data=fields).status_code==201
    fields={'title':'Transcript','owner':'outsider@test.local','file':(io.BytesIO(pdf()),'test.pdf','application/pdf')}
    assert c.post('/api/documents',headers=h,data=fields).status_code==400

def test_deployment_health_and_upload_limit(setup):
    _,c=setup
    assert c.get('/api/health').json=={'status':'ok'}
    assert c.get('/api/session').json['upload_limit_mb']==12

def test_vercel_rejects_missing_persistent_configuration(monkeypatch):
    monkeypatch.setenv('VERCEL','1')
    for key in ['DATABASE_URL','REDIS_URL','SESSION_SECRET','MASTER_KEY','AUDIT_SIGNING_KEY']:
        monkeypatch.delenv(key,raising=False)
    with pytest.raises(RuntimeError,match='Missing deployment configuration'):
        create_app()

def test_environment_secrets_do_not_create_key_files(setup,tmp_path,monkeypatch):
    _,c=setup
    monkeypatch.setenv('AUDIT_SIGNING_KEY',__import__('base64').b64encode(secrets.token_bytes(32)).decode())
    issue(c)
    assert not (tmp_path/'audit.key').exists()
