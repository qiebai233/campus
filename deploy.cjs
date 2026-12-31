'use strict';
// Local Windows deployment helper. No elevation, global PATH edits, or automatic reboot.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),os=require('node:os'),crypto=require('node:crypto');
const {pipeline}=require('node:stream/promises');
const {createInterface}=require('node:readline/promises');
process.chdir(__dirname);
const say=console.log, root=__dirname, tools=path.join(root,'.tools'), build=Number(os.release().split('.')[2]);
const system=path.join(process.env.SystemRoot||'C:\\Windows','System32');
const dockerOptions=['docker.exe',path.join(process.env.ProgramFiles||'C:\\Program Files','Docker','Docker','resources','bin','docker.exe'),path.join(process.env.LOCALAPPDATA||'','Programs','DockerDesktop','resources','bin','docker.exe')];
function read(cmd,args=[],ms=10000){
 const r=cp.spawnSync(cmd,args,{timeout:ms,windowsHide:true,maxBuffer:1024*1024});
 const b=r.stdout||Buffer.alloc(0);
 return r.status===0?b.toString(b.includes(0)?'utf16le':'utf8').trim():'';
}
function run(cmd,args){
 const r=cp.spawnSync(cmd,args,{stdio:'inherit',shell:false});
 if(r.error) say(r.error.message);
 return r.status===0
}
function addPath(dir){
 if(fs.existsSync(dir))process.env.PATH=dir+path.delimiter+process.env.PATH
}
addPath('D:\\Dev\\node,js');addPath('D:\\Dev\\Git\\cmd');
function setJava(){
 const homes=[process.env.JAVA_HOME,'D:\\Dev\\PyCharm\\jbr'];
 const base=path.join(process.env.ProgramFiles||'C:\\Program Files','Eclipse Adoptium');
 if(fs.existsSync(base))for(const dir of fs.readdirSync(base))if(/^jdk-17/.test(dir))homes.unshift(path.join(base,dir));
 const home=homes.find(d=>d&&fs.existsSync(path.join(d,'bin','javac.exe')));
 if(home){process.env.JAVA_HOME=home;addPath(path.join(home,'bin'))}
}
setJava();
const packages=[
 {name:'Maven',url:'maven/maven-3/3.9.16/binaries/apache-maven-3.9.16-bin.zip',dir:'apache-maven-3.9.16',hash:'ed41650d42485cfc243fad22158caf9cbb5dc408ce7a09ddb94dd42a019de929ca43065bfa450612cf12bf78b5cafa3884b96c090de326ff590448c933454af3',main:'bin/mvn.cmd'},
 {name:'JMeter',url:'jmeter/binaries/apache-jmeter-5.6.3.zip',dir:'apache-jmeter-5.6.3',hash:'387fadca903ee0aa30e3f2115fdfedb3898b102e6b9fe7cc3942703094bd2e65b235df2b0c6d0d3248e74c9a7950a36e42625fd74425368342c12e40b0163076',main:'bin/jmeter.bat'}
];
const ready=p=>fs.existsSync(path.join(tools,p.dir,p.main));
const docker=()=>dockerOptions.find(d=>read(d,['--version']));
const winget=()=>read('winget.exe',['--version']);
const wsl=()=>read(path.join(system,'wsl.exe'),['--version']).match(/(\d+)\.(\d+)\.(\d+)/)?.[0];
const goodWSL=s=>{const [a,b,c]=(s||'0.0.0').split('.').map(Number);return a>2||a===2&&(b>1||b===1&&c>=5)};
function config(){
 fs.mkdirSync(tools,{recursive:true});
 const keys=['DB_PASS','ROOT_PASS','MQ_PASS','DEMO_KEY','ADMIN_KEY'];
 if(!fs.existsSync('.env'))fs.writeFileSync('.env',keys.map(k=>k+'='+crypto.randomBytes(20).toString('hex')).join('\n')+'\n',{flag:'wx'});
 const existing=fs.readFileSync('.env','utf8');
 if(!keys.every(k=>new RegExp('^'+k+'=(?!replace_with_)\\S+','m').test(existing)))throw Error('已有 .env 缺少配置或仍为样例，未覆盖。请检查五个变量。');
 say('本地配置 .env 已就绪，未输出密码。')
}
function report(){
 say('\n林间集 | Windows 部署检查\n项目目录 '+root);
 say('Windows '+os.release()+' · '+os.arch()+' · '+Math.round(os.totalmem()/2**30)+' GB');
 say('Node '+process.version+' · '+(read('javac.exe',['-version'])||'未找到 javac')+' · '+(read('git.exe',['--version'])||'未找到 Git'));
 say('WinGet '+(winget()||'不可用')+' · WSL '+(wsl()||'未检测到可用版本')+' · Docker '+(docker()||'未找到'));
 for(const p of packages)say(p.name+' 项目版本 '+(ready(p)?'文件存在':'未安装'));
 if(build<22000)say('此 Windows 10 版本已结束常规支持。Docker Desktop 还受系统维护周期、WSL 和虚拟化条件限制。');
}
function digest(file){return crypto.createHash('sha512').update(fs.readFileSync(file)).digest('hex')}
async function archive(p){
 if(ready(p)){say(p.name+' 已存在，保留原目录');return}
 const name=path.basename(p.url),dest=path.join(tools,p.dir),file=path.join(tools,name);
 if(fs.existsSync(dest))throw Error('已有不完整的工具目录，为避免覆盖请先检查 '+dest);
 if(!fs.existsSync(file)){
  const downloaded=path.join(os.homedir(),'Downloads',name);
  if(fs.existsSync(downloaded)&&digest(downloaded)===p.hash)fs.copyFileSync(downloaded,file,fs.constants.COPYFILE_EXCL);
 }
 if(!fs.existsSync(file)){
  for(const host of ['https://downloads.apache.org/','https://archive.apache.org/dist/']){
   const part=file+'.'+crypto.randomUUID()+'.part';
   try{
    say('下载 '+host+p.url);
    const res=await fetch(host+p.url,{signal:AbortSignal.timeout(300000)});
    if(!res.ok)throw Error('HTTP '+res.status);
    await pipeline(res.body,fs.createWriteStream(part,{flags:'wx'}));
    if(digest(part)!==p.hash)throw Error('SHA-512 校验失败');
    fs.copyFileSync(part,file,fs.constants.COPYFILE_EXCL);break
   }catch(e){say(p.name+' '+(e.cause?.code||e.message))}
   finally{if(fs.existsSync(part))fs.unlinkSync(part)}
  }
 }
 if(!fs.existsSync(file)||digest(file)!==p.hash)throw Error('无有效安装包。可将官方 '+name+' 放入 .tools 后重试。');
 if(!run(path.join(system,'tar.exe'),['-xf',file,'-C',tools])||!ready(p))throw Error('解压失败 '+name);
 say(p.name+' 校验及解压完成')
}
async function prepare(){
 config();let ok=true;
 for(const p of packages)try{await archive(p)}catch(e){say(e.message);ok=false}
 if(ready(packages[0]))ok=run(path.join(system,'cmd.exe'),['/d','/c','.tools\\apache-maven-3.9.16\\bin\\mvn.cmd','-version'])&&ok;
 if(ready(packages[1]))ok=run('java.exe',['-jar',path.join(tools,packages[1].dir,'bin','ApacheJMeter.jar'),'-v'])&&ok;
 return ok
}
function install(id,update=false){
 if(!winget()){say('未能运行 WinGet。请在 Microsoft Store 检查“应用安装程序”（App Installer），然后重新启动向导。');return false}
 say('准备安装 '+id+'，请核对系统显示的发布者、条款和安装选项。');
 return run('winget.exe',['install','--id',id,'--exact','--source','winget','--interactive',...(update?[]:['--no-upgrade'])])
}
async function confirm(q){
 const rl=createInterface({input:process.stdin,output:process.stdout});
 try{return (await rl.question(q+' [y/N] ')).trim().toLowerCase()==='y'}finally{rl.close()}
}
async function stack(){
 const d=docker();
 if(!d){say('缺少 Docker Desktop。请选择菜单 2。');return false}
 if(read(d,['info','--format','{{.OSType}}'],20000)!=='linux'){
  say('请在开始菜单打开 Docker Desktop，切换到 Linux 容器，等待引擎就绪后选择 3。');return false
 }
 const context=read(d,['context','show']);
 const endpoint=read(d,['context','inspect',context,'--format','{{.Endpoints.docker.Host}}']);
 if(process.env.DOCKER_HOST||!endpoint.startsWith('npipe://'))throw Error('仅允许本机 Windows Docker 管道，非本机或自定义 Docker 主机未部署。');
 config();
 const dc=args=>run(d,['compose','-f','compose.yaml',...args]);
 if(!dc(['version'])||!dc(['config','--quiet']))throw Error('Compose 配置校验失败');
 if(!dc(['up','-d','mysql','redis','mq','nacos','es']))throw Error('基础组件未能启动，请检查镜像下载、虚拟化与 Docker 日志。');
 require('./images.cjs')(d,dc,read,run,say);
 say('等待网关注册与服务就绪，最多 4 分钟。');
 const paths=['goods/list','recommend/feed','search/find?q=%E8%87%AA%E8%A1%8C%E8%BD%A6','user/me','trade/orders'];
 async function webReady(){
  try {
   const base='http://127.0.0.1:5174';
   const options={signal:AbortSignal.timeout(4500),redirect:'error'};
   const page=await fetch(base+'/',options);
   const src=(await page.text()).match(/src="(\/assets\/[\w.-]+\.js)"/)?.[1];
   if(!page.ok||!src)return false;
   const script=await fetch(base+src,options);
   return script.ok&&/javascript/.test(script.headers.get('content-type')||'')&&(await script.text()).length>0;
  } catch {return false}
 }
 const end=Date.now()+240000;let missing=paths;
 while(Date.now()<end){
  const checks=await Promise.all(paths.map(async(p,i)=>{
   try{const res=await fetch('http://127.0.0.1:5174/api/'+p,{signal:AbortSignal.timeout(4500),redirect:'error'});
   return i<3?res.ok&&Array.isArray(await res.json()):res.status===401}catch{return false}
  }));
  missing=paths.filter((_,i)=>!checks[i]);
  if(!await webReady() || !await require('./web-ready.cjs')())missing.push('Vue 网页或前端脚本');
  if(!missing.length){
   say('五个服务基础路由检查通过。打开 http://127.0.0.1:5174 ，演示账号的初始密码见 START-HERE.txt，重置过请使用新密码。');
   say('此检查不含真实下单、消息消费、压测及微信小程序。停止服务可在项目目录执行 docker compose stop。');
   return true
  }
  await new Promise(f=>setTimeout(f,3000))
 }
 dc(['ps']);throw Error('以下接口未通过检查：'+missing.join(', '))
}
async function setupDocker(){
 if(docker())return stack();
 if(build<19045||process.arch!=='x64')throw Error('此项目向导只支持 Windows x64 build 19045 及以上。');
 if(!goodWSL(wsl())){
  say('需先有可用 WSL 2 和虚拟机平台。若未启用，请阅读说明，右键 Enable-WSL.cmd 以管理员身份运行，按提示自行重启。');
  if(!(await confirm('如果系统功能已就绪，要通过 WinGet 安装或更新 Microsoft.WSL 吗？')))return false;
  if(!install('Microsoft.WSL',true)||!goodWSL(wsl())){say('WSL 版本未达要求，请检查上方提示。重启后再选 2。');return false}
 }
 if(build<22000&&!await confirm('本机 Windows 10 已结束常规支持，Docker Desktop 可能不受支持。查看官方要求后，仍尝试使用官方安装程序吗？'))return false;
 if(!await confirm('安装 Docker Desktop？安装过程可能要求系统授权、同意许可或重启。'))return false;
 if(!install('Docker.DockerDesktop'))return false;
 say('请先打开 Docker Desktop 完成首次启动。引擎就绪后再选 3。');return true
}
async function main(){
 report();
 let mode=process.argv[2];
 if(!mode){
  say('\n1  安装项目内 Maven 与 JMeter，校验文件及版本\n2  检查 WSL 并引导安装 Docker Desktop\n3  构建和启动五个服务、网页与中间件\n4  安装微信开发者工具\n5  安装 Temurin JDK 17（本机 Maven 编译可选）\n6  本地检查与生成 .env，不下载\n0  退出');
  const rl=createInterface({input:process.stdin,output:process.stdout});
  try{mode=(await rl.question('输入序号：')).trim()}finally{rl.close()}
 }
 switch(mode){
 case '1':return prepare();
 case '2':return setupDocker();
 case '3':return stack();
 case '4':return install('Tencent.WeixinDevTools');
 case '5':return install('EclipseAdoptium.Temurin.17.JDK');
 case '6':config();return true;
 case '0':return true;
 default:throw Error('请选择 0 至 6。')
 }
}
main().then(ok=>{if(!ok)process.exitCode=1}).catch(e=>{console.error(e.message);process.exitCode=1});

