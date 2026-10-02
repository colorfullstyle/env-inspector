'use strict';
const $=id=>document.getElementById(id);
const publicPrefixes=['NEXT_PUBLIC_','VITE_','PUBLIC_','REACT_APP_'];
function parseEnv(text){const entries=[],issues=[],seen=new Map();const add=(type,title,detail)=>issues.push({type,title,detail});
 text.split(/\r?\n/).forEach((raw,index)=>{const line=raw.trim(),n=index+1;if(!line||line.startsWith('#'))return;const normal=line.replace(/^export\s+/,'');const pos=normal.indexOf('=');if(pos<1){add('error',`${n}번 줄 형식 오류`,'KEY=value 한 줄 형식이어야 합니다. 여러 줄 문자열은 지원하지 않습니다.');return;}const key=normal.slice(0,pos).trim();let value=normal.slice(pos+1).trim();if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)){add('error',`${n}번 줄 키 이름 오류`,'키는 영문·숫자·밑줄을 사용하며 숫자로 시작할 수 없습니다.');return;}
 if(value.startsWith('"')||value.startsWith("'")){const quote=value[0];let end=-1;for(let i=1;i<value.length;i++){if(value[i]===quote){let slashes=0;for(let j=i-1;j>=0&&value[j]==='\\';j--)slashes++;if(quote==="'"||slashes%2===0){end=i;break;}}}if(end<0){add('error',`${key} 따옴표 오류`,`${n}번 줄: 닫히지 않은 따옴표 또는 지원하지 않는 여러 줄 문자열입니다.`);return;}const trailing=value.slice(end+1).trim();if(trailing&&!trailing.startsWith('#')){add('error',`${key} 값 뒤 문법 오류`,`${n}번 줄: 닫힌 따옴표 뒤에는 주석만 올 수 있습니다.`);return;}value=value.slice(0,end+1);}else{value=value.split('#')[0].trim();}
 if(seen.has(key))add('error',`${key} 중복 선언`,`${seen.get(key)}번 줄과 ${n}번 줄에 같은 키가 있습니다.`);else seen.set(key,n);
 if(!value||value==='""'||value==="''")add('warn',`${key} 빈 값`,`${n}번 줄에 유효한 값이 없습니다.`);
 if(/\$\{|\$\(/.test(value))add('warn',`${key} 확장 표현식`, '이 도구는 변수 확장이나 명령 치환을 실행하지 않습니다. 로더 동작을 확인하세요.');
 const upper=key.toUpperCase();if(publicPrefixes.some(p=>upper.startsWith(p))&&/SECRET|TOKEN|PASSWORD|PRIVATE|KEY|CREDENTIAL|DATABASE_URL/.test(upper))add('warn',`${key} 공개 변수 확인`,'브라우저 번들에 공개되는 키인지 프레임워크 설정을 확인하세요. 이름 기반 경고입니다.');
 entries.push({key,value,lineNumber:n});});
 const required=[...new Set($('requiredKeys').value.split(/[\s,]+/).filter(Boolean))];for(const key of required){if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)){add('error','필수 키 형식 오류','필수 키 목록에는 값 없이 KEY 이름만 입력하세요.');continue;}if(!seen.has(key))add('error',`${key} 필수 키 누락`,'입력 파일에 이 키가 선언되어 있지 않습니다.');}
 return {entries,issues};
}
function setStatus(text,level='ok'){$('status').textContent=text;$('status').className='status '+level;}
function inspectEnv(){const {entries,issues}=parseEnv($('envInput').value),errors=issues.filter(x=>x.type==='error').length,warnings=issues.filter(x=>x.type==='warn').length;const valid=entries.length>0&&!errors;
 $('cleanOutput').value=valid?entries.slice().sort((a,b)=>a.key.localeCompare(b.key)).map(e=>e.key+'='+e.value).join('\n'):'';$('copyBtn').disabled=$('exampleBtn').disabled=!valid;
 $('keyCount').textContent=entries.length;$('errorCount').textContent=errors;$('warnCount').textContent=warnings;$('duplicateCount').textContent=issues.filter(x=>x.title.includes('중복')).length;
 $('issueList').replaceChildren();for(const issue of issues){const div=document.createElement('div');div.className='issue '+issue.type;const title=document.createElement('strong'),detail=document.createElement('span');title.textContent=issue.title;detail.textContent=issue.detail;div.append(title,detail);$('issueList').append(div);}if(!issues.length&&entries.length){const div=document.createElement('div');div.className='issue info';div.textContent='문법상 큰 문제가 발견되지 않았습니다. 실제 값의 유효성은 앱에서 확인하세요.';$('issueList').append(div);}
 $('resultLabel').textContent=entries.length||issues.length?'검사 완료':'대기 중';setStatus(errors?'오류를 수정하면 정리본을 복사할 수 있습니다.':warnings?'주의 항목을 확인하세요.':entries.length?'검사 완료 · 값의 의미나 실제 접속은 확인하지 않았습니다.':'.env 내용을 입력하세요.',errors?'bad':warnings?'warn':'ok');return {entries,valid};
}
$('inspectBtn').addEventListener('click',inspectEnv);$('envInput').addEventListener('input',inspectEnv);$('requiredKeys').addEventListener('input',inspectEnv);
$('clearBtn').addEventListener('click',()=>{$('envInput').value='';$('requiredKeys').value='';inspectEnv();});
$('sampleBtn').addEventListener('click',()=>{$('envInput').value='NODE_ENV=development\nPORT=3000 # 개발 포트\nLABEL="dev #1"\nNEXT_PUBLIC_SECRET_KEY=sample_only\nEMPTY=\nPORT=8080';$('requiredKeys').value='NODE_ENV, PORT, DATABASE_URL';inspectEnv();});
$('copyBtn').addEventListener('click',async()=>{if(!inspectEnv().valid)return;try{await navigator.clipboard.writeText($('cleanOutput').value);setStatus('정리본을 복사했습니다. 원본 값이 포함되어 있습니다.');}catch{setStatus('복사 권한 없음 · 정리본을 직접 선택하세요.','bad');}});
$('envFile').addEventListener('change',async event=>{const file=event.target.files[0];if(!file)return;if(file.size>1024*1024){setStatus('파일은 1 MB 이하만 불러올 수 있습니다.','bad');event.target.value='';return;}try{$('envInput').value=await file.text();inspectEnv();}catch{setStatus('파일을 읽을 수 없습니다.','bad');}event.target.value='';});
$('exampleBtn').addEventListener('click',()=>{const {entries,valid}=inspectEnv();if(!valid)return;const text='# 실제 값은 별도 비공개 .env에서 설정하세요.\n'+entries.slice().sort((a,b)=>a.key.localeCompare(b.key)).map(e=>e.key+'=').join('\n')+'\n';const u=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='env.example';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});inspectEnv();
