/* HS Mídia: entrega de vídeo, comprovante Pix, avaliação e relatos (Supabase Storage) */
(function(){
const SBU="https://ejcbrzutnrhqjptyvttj.supabase.co",SBK="sb_publishable_qc5YDkbREBMUYTdRMvjdBQ_kG35E9da";
const h=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const safe=n=>String(n).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Za-z0-9._-]+/g,"-").replace(/^-+|-+$/g,"").slice(-60)||"arquivo";
const okUrl=u=>{try{const x=new URL(u);return x.protocol==="https:"||x.protocol==="http:"}catch(e){return false}};
const stamp=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
async function upload(sb,bucket,path,file,maxMB){
 if(file.size>maxMB*1048576)throw new Error("Arquivo maior que "+maxMB+" MB.");
 const r=await sb.storage.from(bucket).upload(path,file,{upsert:false,contentType:file.type||undefined});
 if(r.error)throw new Error(r.error.message);return path}
async function signed(sb,bucket,path,download){
 const r=await sb.storage.from(bucket).createSignedUrl(path,3600,download?{download:download}:undefined);
 return r.data?r.data.signedUrl:null}
function field(label,el){const w=h("div");w.append(h("label",null,label),el);return w}
function inp(ph,type){const i=h("input");i.type=type||"text";if(ph)i.placeholder=ph;return i}
function fileIn(acc){const i=h("input");i.type="file";i.accept=acc;i.style.padding="10px";return i}

/* ADMIN: formulário de entrega para uma reserva */
window.xDeliveryForm=function(sb,b,onSaved){
 const box=h("div","card");box.style.cssText="margin:8px 0;background:#121212";
 box.append(h("b",null,"Entregar material · "+b.client_name));
 const msg=h("div","err");
 const title=inp("Título (ex.: Vídeo final — Fest Hair)");title.value=b.service_name;
 const vf=fileIn("video/*"),vu=inp("ou cole o link do vídeo (https://…)","url");
 const pu=inp("Link das fotos (Drive, Dropbox…) https://…","url");
 const af=fileIn("video/*"),au=inp("ou link do After Movie (https://…)","url");
 const ex=h("div"),exs=[];
 function addEx(){const r=h("div");r.style.cssText="border:1px solid #2a2a2a;border-radius:14px;padding:10px;margin-top:8px";
  const t=inp("Título (ex.: Vídeo gravado por fora)"),f=fileIn("video/*"),u=inp("ou link (https://…)","url");r.append(t,f,u);ex.append(r);exs.push({t,f,u})}
 const add=h("button","mini","+ Outro vídeo gravado por fora");add.type="button";add.onclick=addEx;
 const go=h("button","btn","Enviar ao cliente");go.style.marginTop="14px";
 box.append(field("Título",title),field("Vídeo principal (até 50 MB)",vf),vu,field("Fotos",pu),field("Card do After Movie",af),au,h("label",null,"Vídeos gravados por fora"),ex,add,go,msg);
 go.onclick=async()=>{msg.style.color="";msg.textContent="";
  const links=[vu.value,pu.value,au.value,...exs.map(e=>e.u.value)].map(s=>s.trim()).filter(Boolean);
  if(links.some(l=>!okUrl(l))){msg.textContent="Algum link não é válido (use https://…).";return}
  if(!vf.files[0]&&!vu.value.trim()&&!pu.value.trim()&&!af.files[0]&&!au.value.trim()&&!exs.length){msg.textContent="Adicione pelo menos um item.";return}
  go.disabled=true;msg.style.color="#7fd4ff";msg.textContent="Enviando… não feche esta tela.";
  try{
   const dir=b.id+"/";const row={booking_id:b.id,title:title.value.trim()||"Seu material",video_url:vu.value.trim()||null,photos_url:pu.value.trim()||null,after_url:au.value.trim()||null,extras:[]};
   if(vf.files[0])row.video_path=await upload(sb,"entregas",dir+stamp()+"-"+safe(vf.files[0].name),vf.files[0],50);
   if(af.files[0])row.after_path=await upload(sb,"entregas",dir+stamp()+"-"+safe(af.files[0].name),af.files[0],50);
   for(const e of exs){const it={title:e.t.value.trim().slice(0,80)||"Vídeo"};
    if(e.f.files[0])it.path=await upload(sb,"entregas",dir+stamp()+"-"+safe(e.f.files[0].name),e.f.files[0],50);
    else if(e.u.value.trim())it.url=e.u.value.trim();else continue;row.extras.push(it)}
   const r=await sb.from("deliveries").insert(row);if(r.error)throw new Error(r.error.message);
   const {data}=await sb.auth.getSession();
   fetch(SBU+"/functions/v1/notify",{method:"POST",headers:{"Content-Type":"application/json",apikey:SBK,Authorization:"Bearer "+data.session.access_token},body:JSON.stringify({action:"delivered",booking_id:b.id})}).catch(()=>{});
   msg.textContent="Enviado! O cliente foi avisado.";if(onSaved)onSaved()}
  catch(e){msg.style.color="";msg.textContent=e.message;go.disabled=false}};
 /* entregas anteriores */
 sb.from("deliveries").select("id,title,created_at").eq("booking_id",b.id).order("created_at",{ascending:false}).then(({data})=>{
  (data||[]).forEach(d=>{const r=h("div","sub","Já enviado: "+d.title+" · "+new Date(d.created_at).toLocaleDateString("pt-BR")+" ");r.style.margin="8px 0 0";
   const x=h("button","mini","Remover");x.onclick=async()=>{if(confirm("Remover esta entrega?")){await sb.from("deliveries").delete().eq("id",d.id);r.remove()}};r.append(x);box.insertBefore(r,box.children[1])})});
 return box};

/* ADMIN: ver comprovante */
window.xProofBtn=function(sb,b){
 if(!b.proof_path)return null;
 const m=h("button","mini","Ver comprovante");
 m.onclick=async()=>{const u=await signed(sb,"comprovantes",b.proof_path);if(u)window.open(u,"_blank","noopener")};return m};

/* CLIENTE (anônimo, pelo token): envio de comprovante */
window.xProofUpload=function(sb,token,onDone){
 const w=h("div");w.style.margin="16px 0";
 w.append(h("label",null,"Comprovante do Pix (opcional, foto ou PDF até 5 MB)"));
 const f=fileIn("image/*,application/pdf");const m=h("div","err");
 const go=h("button","btn ghost","Enviar comprovante");go.style.marginTop="10px";
 go.onclick=async()=>{m.style.color="";m.textContent="";const file=f.files[0];if(!file){m.textContent="Escolha o arquivo.";return}
  go.disabled=true;try{const p=await upload(sb,"comprovantes",token+"/"+stamp()+"-"+safe(file.name),file,5);
   const r=await sb.rpc("attach_proof",{p_token:token,p_path:p});if(r.error)throw new Error(r.error.message);
   m.style.color="#7fd4ff";m.textContent="Comprovante enviado ✓";if(onDone)onDone(p)}catch(e){m.textContent=e.message;go.disabled=false}};
 w.append(f,go,m);return w};

/* CLIENTE logado: entregas e avaliação */
window.xDeliveryView=async function(sb,b){
 const {data}=await sb.from("deliveries").select("*").eq("booking_id",b.id).order("created_at",{ascending:false});
 if(!(data||[]).length)return null;
 const wrap=h("div");
 for(const d of data){
  const c=h("div","card");c.style.cssText="margin-top:12px;background:#121212";
  c.append(h("b",null,"🎬 "+d.title));
  if(d.video_path||d.video_url){
   const url=d.video_path?await signed(sb,"entregas",d.video_path):d.video_url;
   if(url&&d.video_path){const v=h("video");v.controls=true;v.playsInline=true;v.preload="metadata";v.src=url;v.style.cssText="width:100%;border-radius:14px;margin-top:10px;background:#000";c.append(v)}
   if(url){const a=h("a","btn",d.video_path?"Baixar vídeo":"Abrir vídeo");a.style.cssText="display:flex;margin-top:10px;text-decoration:none";
    a.href=d.video_path?await signed(sb,"entregas",d.video_path,safe(d.title)+".mp4"):d.video_url;a.target="_blank";a.rel="noopener";c.append(a)}}
  if(d.photos_url){const a=h("a","btn ghost","📷 Ver as fotos");a.href=d.photos_url;a.target="_blank";a.rel="noopener";a.style.cssText="display:flex;margin-top:10px;text-decoration:none";c.append(a)}
  async function card(label,path,url,fname){
   const k=h("div");k.style.cssText="border:1px solid #2a2a2a;border-radius:16px;padding:14px;margin-top:12px";k.append(h("b",null,label));
   const u=path?await signed(sb,"entregas",path):url;
   if(path&&u){const v=h("video");v.controls=true;v.playsInline=true;v.preload="metadata";v.src=u;v.style.cssText="width:100%;border-radius:12px;margin-top:10px;background:#000";k.append(v)}
   const a=h("a","btn ghost",path?"Baixar":"Abrir");a.style.cssText="display:flex;margin-top:10px;text-decoration:none";
   a.href=path?await signed(sb,"entregas",path,fname):url;a.target="_blank";a.rel="noopener";k.append(a);c.append(k)}
  if(d.after_path||d.after_url)await card("🎞️ After Movie",d.after_path,d.after_url,"after-movie.mp4");
  for(const e of (d.extras||[]))await card("🎥 "+String(e.title||"Vídeo"),e.path,e.url,safe(e.title||"video")+".mp4");
  wrap.append(c)}
 return wrap};

window.xReview=async function(sb,b){
 const end=new Date(b.day+"T"+b.end_time);if(b.status!=="confirmed"||end>new Date())return null;
 const {data}=await sb.from("reviews").select("*").eq("booking_id",b.id).maybeSingle();
 const w=h("div");w.style.marginTop="14px";
 if(data){w.append(h("div","sub","Sua avaliação: "+"★".repeat(data.rating)+"☆".repeat(5-data.rating)+(data.comment?" — "+data.comment:"")));return w}
 w.append(h("b",null,"Como foi o serviço?"));
 let n=0;const stars=h("div");stars.style.cssText="font-size:34px;letter-spacing:6px;margin:8px 0;cursor:pointer";
 const paint=()=>{stars.textContent="";for(let i=1;i<=5;i++){const s=h("span",null,i<=n?"★":"☆");s.onclick=()=>{n=i;paint()};stars.append(s)}};paint();
 const cm=h("textarea");cm.maxLength=500;cm.placeholder="Comentário (opcional)";cm.rows=3;
 const m=h("div","err");const go=h("button","btn","Enviar avaliação");go.style.marginTop="10px";
 go.onclick=async()=>{m.textContent="";if(!n){m.textContent="Escolha de 1 a 5 estrelas.";return}go.disabled=true;
  const r=await sb.from("reviews").insert({booking_id:b.id,rating:n,comment:cm.value.trim().slice(0,500)||null});
  if(r.error){m.textContent="Não foi possível enviar: "+r.error.message;go.disabled=false;return}
  w.textContent="";w.append(h("div","sub","Obrigado pela avaliação! ★"))};
 w.append(stars,cm,go,m);return w};

/* RELATO (página pública) */
window.xReport=async function(sb,msgEl,message,contact,file){
 let photo=null;if(file)photo=await upload(sb,"relatos","r/"+stamp()+"-"+safe(file.name),file,3);
 const r=await sb.rpc("submit_report",{p_message:message,p_contact:contact||null,p_photo:photo});
 if(r.error)throw new Error(r.error.message)};

window.xSigned=signed;
})();
