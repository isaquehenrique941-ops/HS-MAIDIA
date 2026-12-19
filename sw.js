self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",()=>{});
self.addEventListener("push",e=>{let d={};try{d=e.data.json()}catch(_){}
 e.waitUntil(self.registration.showNotification(d.title||"HS Mídia",{body:d.body||"",icon:"/icons/icon-192.png",badge:"/icons/icon-192.png",data:{url:d.url||"/app"}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();const u=e.notification.data&&e.notification.data.url||"/app";
 e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>{for(const c of l){if(c.url.includes(u)&&"focus"in c)return c.focus()}return self.clients.openWindow(u)}))});
