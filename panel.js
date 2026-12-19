/* Segunda etapa do painel: senha do painel (PBKDF2 no servidor) */
async function panelCall(sb,SB_URL,SB_KEY,body){const {data}=await sb.auth.getSession();
 const r=await fetch(SB_URL+"/functions/v1/panel",{method:"POST",headers:{"Content-Type":"application/json",apikey:SB_KEY,Authorization:"Bearer "+(data.session?data.session.access_token:SB_KEY)},body:JSON.stringify(body)});
 return r.json().catch(()=>({code:"server_error"}))}
const PANEL_MSG={rate_limited:"Muitas tentativas. Aguarde 15 minutos e tente de novo.",invalid_credentials:"Não foi possível entrar. Confira a senha.",invalid_password:"Use letras e números, com pelo menos 10 caracteres.",setup_required:"Crie a senha do painel.",already_configured:"A senha já foi criada. Entre com ela.",unauthorized:"Entre de novo na sua conta.",forbidden:"Esse e-mail não tem acesso.",setup_failed:"Não foi possível salvar a senha. Tente de novo.",server_error:"Não foi possível agora. Tente de novo."};
async function panelGate(sb,SB_URL,SB_KEY,box,onOk,onOut){
 box.textContent="";const st=await panelCall(sb,SB_URL,SB_KEY,{action:"status"});
 if(st.code==="unauthorized"||st.code==="forbidden"){await sb.auth.signOut();onOut(PANEL_MSG[st.code]);return}
 const setup=!st.configured;
 const c=document.createElement("div");c.className="card";c.style.cssText="max-width:420px;margin:24px auto";
 const h=document.createElement("h1");h.style.fontSize="28px";h.textContent=setup?"Crie a senha do painel":"Senha do painel";
 const p=document.createElement("p");p.className="sub";p.textContent=setup?"Segunda proteção: use letras e números, com pelo menos 10 caracteres. Ela é guardada com hash.":"Digite a senha do painel para continuar.";
 const i=document.createElement("input");i.type="password";i.autocomplete=setup?"new-password":"current-password";i.maxLength=200;
 const e=document.createElement("div");e.className="err";
 const b=document.createElement("button");b.className="btn";b.textContent=setup?"Criar senha":"Entrar";b.style.marginTop="14px";
 const o=document.createElement("button");o.className="btn ghost";o.textContent="Sair";o.style.cssText="margin:14px 0 0 8px";o.onclick=async()=>{await sb.auth.signOut();onOut("")};
 b.onclick=async()=>{e.textContent="";b.disabled=true;const r=await panelCall(sb,SB_URL,SB_KEY,{action:setup?"setup":"login",password:i.value});b.disabled=false;
  if(r.ok){await sb.auth.refreshSession();onOk()}else e.textContent=PANEL_MSG[r.code]||PANEL_MSG.server_error};
 i.onkeydown=ev=>{if(ev.key==="Enter")b.click()};
 c.append(h,p,i,e,b,o);box.append(c);i.focus()}
