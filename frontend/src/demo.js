import '../../M1/web/display-format.js';
import '../../DAIKIN/web/screen-appearance.js';
import '../../DAIKIN/web/screen-layout.js';
import '../../common/web/demo-screen.js';
import '../../common/web/demo.js';
import {watchEffect} from 'vue';
import {t,language} from './i18n.js';
const devices=new Map();
window.PhicommDemo.devices=devices;
function addDevice({model,mac,version='v2'}){
 const device=window.PhicommDemo.create(model);
 device.state.device_id=mac;
 device.state.name=model==='daikin'?'DAIKIN G2':model==='daikin-g3'?'DAIKIN G3':model.toUpperCase();
 device.record={model:device.state.model,mac,version,username:'demo',mqtt_username:'demo',status:'active'};
 devices.set(mac,device);
}
['tc1','m1','a1','daikin','s30-v1b','daikin-g3'].forEach((model,i)=>addDevice({model,mac:'aabbccddee0'+(i+1)}));
window.fetch=async(url,options={})=>{
 let path=String(url).split('?')[0],data={};
 if(!path.startsWith('/api/'))throw Error(t('demo.networkBlocked'));
 if(path==='/api/auth/me'||path==='/api/auth/login')data={username:'demo',mqtt_username:'demo',aliases:[],is_admin:false};
 else if(path==='/api/register/status')data={enabled:true,mqtt_ws_uri:'wss://demo.invalid/mqtt'};
 else if(path==='/api/devices'){
  if(options.method==='POST'){
   const record=JSON.parse(options.body);
   if(devices.has(record.mac))throw Error(t('p.bf5557c8f16a'));
   addDevice(record);
  }
  data=Array.from(devices.values(),device=>device.record);
 }else if(path.startsWith('/api/devices/')&&options.method==='DELETE')devices.delete(path.split('/').pop());
 else if(path.startsWith('/api/analytics'))data={};
 return new Response(JSON.stringify(data),{status:200,headers:{'Content-Type':'application/json'}});
};
const banner=document.createElement('div'),summary=document.createElement('span');banner.append(summary);banner.style='padding:8px;text-align:center;background:#c7ed70;color:#1b3028;font-size:12px';document.body.prepend(banner);

const platformLink=document.createElement('a');platformLink.href='https://phicomm-io.github.io/iotcloud/';platformLink.style='display:inline-block;margin-left:12px;padding:6px 0;color:inherit;font-weight:600';if(!document.querySelector('[data-demo-home]'))banner.append(platformLink);
watchEffect(()=>{window.PhicommDemo.setLanguage(language.value);summary.textContent=t('demo.banner');platformLink.textContent=t('demo.openPlatform');});
