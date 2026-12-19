/* HS Mídia PWA: Supabase, instalação obrigatória e push */
const SB_URL="https://ejcbrzutnrhqjptyvttj.supabase.co",SB_KEY="sb_publishable_qc5YDkbREBMUYTdRMvjdBQ_kG35E9da";
const VAPID="BOBSLkHoTqhz1-4MRV8mFYefmMzdGXhrpOwqeI8y3yM07J2tm3OgOYEps4RRko6mEkZIsBzuWu-OLTvz2UiPJ3E";
const sb=supabase.createClient(SB_URL,SB_KEY);
const $=id=>document.getElementById(id);
function mk(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
const isStandalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
let deferred=null;addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;const b=$("ib");if(b)b.classList.remove("hide")});
if("serviceWorker"in navigator)navigator.serviceWorker.register("/sw.js");
/* Bloqueia o uso até instalar o app */
function installGate(){
 if(isStandalone())return true;
 const g=mk("div","gate");
 g.append(mk("h2",null,"Instale o app para continuar"),mk("p",null,"Este painel funciona como aplicativo, sem baixar nada na loja. Instale na tela inicial para receber as notificações."));
 const ib=mk("button","btn hide","Instalar agora");ib.id="ib";ib.onclick=async()=>{if(deferred){deferred.prompt();await deferred.userChoice}};g.append(ib);
 const s=mk("div","sum");
 if(isIOS()){s.append(mk("div",null,"No iPhone, abra esta página no Safari e:"),mk("div",null,"1. Toque no botão Compartilhar (quadrado com seta)"),mk("div",null,"2. Escolha “Adicionar à Tela de Início”"),mk("div",null,"3. Abra o app pelo ícone HS Mídia"))}
 else{s.append(mk("div",null,"No Android/Chrome: toque em “Instalar agora” ou no menu ⋮ → “Instalar app”."),mk("div",null,"No computador: clique no ícone de instalar na barra de endereço."),mk("div",null,"Depois abra pelo ícone HS Mídia."))}
 g.append(s);document.body.append(g);if(deferred)ib.classList.remove("hide");return false}
const u8=b=>{const p="=".repeat((4-b.length%4)%4),r=atob((b+p).replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
async function enablePush(email){
 if(!("Notification"in window)||!("PushManager"in window))throw new Error("Este aparelho não suporta notificações. No iPhone, abra pelo app instalado.");
 const p=await Notification.requestPermission();if(p!=="granted")throw new Error("Permissão de notificação negada.");
 const reg=await navigator.serviceWorker.ready;
 let sub=await reg.pushManager.getSubscription();
 if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(VAPID)});
 const j=sub.toJSON();
 const r=await sb.from("push_subs").upsert({email,endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth},{onConflict:"endpoint"});
 if(r.error)throw new Error(r.error.message)}
async function callNotify(body){const {data}=await sb.auth.getSession();
 return fetch(SB_URL+"/functions/v1/notify",{method:"POST",headers:{"Content-Type":"application/json",apikey:SB_KEY,Authorization:"Bearer "+(data.session?data.session.access_token:SB_KEY)},body:JSON.stringify(body)}).then(r=>r.json()).catch(()=>({}))}
/* Login: Google, Apple e código por e-mail */
function loginBox(onDone,opts){
 const box=mk("div","card");box.style.cssText="max-width:420px;margin:24px auto";
 box.append(mk("h1",null,"Entrar"));box.lastChild.style.fontSize="30px";
 box.append(mk("p","sub",opts&&opts.sub||"Entre com sua conta."));
 const err=mk("div","err");
 const oauth=(prov)=>async()=>{err.textContent="";const r=await sb.auth.signInWithOAuth({provider:prov,options:{redirectTo:location.origin+location.pathname}});if(r.error)err.textContent="Login com "+(prov==="google"?"Google":"Apple")+" ainda não está ativado: "+r.error.message};
 const g=mk("button","btn","Entrar com Google");g.style.width="100%";g.onclick=oauth("google");
 const a=mk("button","btn ghost","Entrar com Apple");a.style.cssText="width:100%;margin-top:10px";a.onclick=oauth("apple");
 box.append(g,a,mk("label",null,"Ou receba um código por e-mail"));
 const em=mk("input");em.type="email";em.placeholder="seu@email.com";em.autocomplete="email";
 const cd=mk("input","hide");cd.inputMode="numeric";cd.placeholder="Código recebido";cd.autocomplete="one-time-code";cd.style.marginTop="10px";
 const go=mk("button","btn ghost","Enviar código");go.style.cssText="width:100%;margin-top:10px";
 let sent=false,busy=false;
 const msg=m=>/rate limit|security purposes/i.test(m)?"Aguarde um minuto antes de pedir outro código.":/Database error saving/i.test(m)?"Já enviamos o código. Confira seu e-mail.":/invalid|expired/i.test(m)?"Código inválido ou expirado.":m;
 go.onclick=async()=>{if(busy)return;err.textContent="";
  if(!sent){const v=em.value.trim();if(!/^\S+@\S+\.\S+$/.test(v)){err.textContent="Digite um e-mail válido.";return}
   busy=true;go.disabled=true;const r=await sb.auth.signInWithOtp({email:v,options:{shouldCreateUser:true}});busy=false;go.disabled=false;
   if(r.error&&!/Database error saving/i.test(r.error.message)){err.textContent=msg(r.error.message);return}
   sent=true;cd.classList.remove("hide");cd.focus();go.textContent="Entrar com o código";err.style.color="#7fd4ff";err.textContent="Enviamos um código para o seu e-mail. Digite-o acima."}
  else{const t=cd.value.trim().replace(/\s/g,"");if(!t){err.style.color="";err.textContent="Digite o código recebido por e-mail.";return}
   busy=true;go.disabled=true;const r=await sb.auth.verifyOtp({email:em.value.trim(),token:t,type:"email"});busy=false;go.disabled=false;
   if(r.error){err.style.color="";err.textContent=msg(r.error.message);return}onDone()}};
 box.append(em,cd,go,err);return box}
