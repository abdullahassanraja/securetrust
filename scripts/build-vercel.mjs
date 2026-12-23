import {execFileSync} from 'node:child_process';
import {cpSync,existsSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';

const npm=process.platform==='win32'?'npm.cmd':'npm';
execFileSync(npm,['ci','--prefix','frontend','--no-audit','--no-fund'],{stdio:'inherit',shell:process.platform==='win32'});
execFileSync(npm,['run','build','--prefix','frontend'],{stdio:'inherit',shell:process.platform==='win32'});
const source=resolve('frontend/dist');
if(!existsSync(resolve(source,'index.html')))throw Error('Frontend output is missing.');
mkdirSync('public',{recursive:true});
cpSync(source,'public',{recursive:true});
mkdirSync('backend/templates',{recursive:true});
cpSync(resolve(source,'index.html'),'backend/templates/index.html');
if(process.env.INITIALIZE_DATABASE==='1'){
  execFileSync('python',['scripts/initialize-cloud.py'],{stdio:'inherit'});
}
