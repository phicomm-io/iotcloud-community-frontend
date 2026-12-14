<script setup>
import {language, t} from '../i18n.js';

import {ref,onMounted,onBeforeUnmount,computed} from 'vue';
import {api} from '../account';
const days=ref(7),data=ref(null),error=ref(''),busy=ref(false);
const website = ref(false), pagesEnabled = ref(false);
let timer, sequence = 0, stopped = false;
async function refresh() {
  const id = ++sequence;
  busy.value = true;
  try {
    const path = website.value ? '/admin/analytics/pages' : '/admin/analytics';
    const next = await api(path + '?days=' + days.value);
    if (id !== sequence || stopped) return;
    if (!website.value) pagesEnabled.value = next.pages_enabled;
    data.value = next;
    error.value = '';
  } catch (e) {
    if (id === sequence && !stopped) error.value = e.message;
  } finally {
    if (id === sequence && !stopped) busy.value = false;
  }
}
function switchView(value) {
  if (website.value === value) return;
  website.value = value;
  data.value = null;
  error.value = '';
  refresh();
}
onMounted(()=>{refresh();timer=setInterval(refresh,30000);});onBeforeUnmount(()=>{stopped=true;clearInterval(timer);});
const trend=computed(()=>{const values=new Map((data.value?.trend||[]).map(x=>[x.name,x.count]));const now=data.value?.today ? new Date(data.value.today+'T00:00:00Z') : new Date();return Array.from({length:data.value?.days||7},(_,i)=>{const date=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()-(data.value?.days||7)+1+i));const name=date.toISOString().slice(0,10);return {name,count:values.get(name)||0};});});
const max=computed(()=>Math.max(1,...trend.value.map(x=>x.count)));
const names={login:t('p.352264074c46'),mqtt_connect:t('p.b3ffbff70344'),device_view:t('p.8686a751eccd'),desktop:t('p.f48d334495f6'),tablet:t('p.2e48db143a3c'),mobile:t('p.2e07333c8c74'),'/':t('p.3676350d0e25'),'/login':t('p.1e2df9c3075a'),'/register':t('p.c4fb62202bad'),'/guest':t('p.9d4203bc7896'),'/admin':t('p.87354adb1c31'),'/settings':t('p.c49378a04488'),'/guest/settings':t('p.25b0f62671f7')};
const platformGroups=[['models',t('p.de347a31b792'),t('p.c26f46f29531')],['registered_models',t('p.7410fee5c5fc'),t('p.fd4916def959')],['pages',t('p.25674bd5909c'),t('p.bcf9b9047232')],['referrers',t('p.c8f605887106'),t('p.6f49b1f636dd')],['browsers',t('p.e19c3b9e266c'),t('p.bcf9b9047232')],['systems',t('p.360480034cc3'),t('p.bcf9b9047232')],['screens',t('p.dc6c27920234'),t('p.bcf9b9047232')],['actions',t('p.4e4944059d24'),t('p.a3e07f07e76c')]];
const uv = t('p.cb67b74b1249'), pv = t('p.cdf0bd9bccd4'), visits = t('p.0339c61fb3dc');
const clicks = t('pages.clicks');
const websiteGroups = [
  ['pages', t('p.25674bd5909c'), pv], ['referrers', t('p.c8f605887106'), visits],
  ['countries', t('pages.countries'), uv],
  ['variants', t('pages.variants'), clicks], ['kinds', t('pages.kinds'), clicks],
  ['versions', t('pages.versions'), clicks], ['channels', t('pages.channels'), clicks],
  ['actions', t('pages.actions'), uv], ['screens', t('p.dc6c27920234'), uv],
  ['browsers', t('p.e19c3b9e266c'), pv], ['systems', t('p.360480034cc3'), pv],
];
const metrics = computed(() => website.value ? [
  ['visitors', uv], ['pageviews', pv], ['visits', visits],
  ['downloaders', t('pages.downloaders')], ['clicks', clicks], ['cloud', t('pages.cloud')],
] : [
  ['pageviews', pv], ['visitors', uv], ['visits', visits],
  ['active', t('p.2bcb6bda271a')], ['events', t('p.4e4944059d24')],
]);
const deviceNames = {tc1:'TC1', a1:'A1', m1:'M1', s30:'S30M-V1B', 'daikin-g1':'DAIKIN G1', daikin:'DAIKIN G2', 'daikin-g3':'DAIKIN G3'};
const labels = {iotcloud:t('pages.platform'), github:'GitHub', rbl:'RBL', stock_ua:'STOCK_UA', 'mcu-ota':'M1 OTA'};
const regions = computed(() => Intl.DisplayNames && new Intl.DisplayNames([language.value], {type:'region'}));
function rowName(key, name) {
  if (key === 'countries') return name ? regions.value?.of(name) || name : t('pages.unknown');
  if (!website.value || key === 'screens') return names[name] || name;
  if (key === 'pages' && name === '/') return t('pages.home');
  if (key === 'referrers' && !name) return t('pages.direct');
  if (key === 'kinds' && name === 'full') return t('pages.image');
  if (['actions', 'kinds', 'channels', 'variants'].includes(key)) return labels[name] || t('pages.' + name);
  return name;
}
function width(rows,count){return Math.max(2,Math.round(count/Math.max(1,...rows.map(x=>x.count))*100))+'%';}
</script>
<template>
<section class="analytics" :aria-label="t('p.3943942fd1d2')">
 <header class="analytics-heading"><div><span class="eyebrow">{{t('p.3ff592a3e232')}}</span><h2>{{t('p.3943942fd1d2')}}</h2><p class="help">{{t(website ? 'pages.help' : 'p.09890ce5ab30')}}</p></div><div class="analytics-filters"><label>{{t('p.878000ecadf6')}}<select v-model="days" @change="refresh"><option :value="1">{{t('p.d5f5a7a01073')}}</option><option :value="7">{{t('p.2261b06712a3')}}</option><option :value="30">{{t('p.f729bb3d3f7e')}}</option><option :value="90">{{t('p.0909522d9092')}}</option></select></label><button :disabled="busy" @click="refresh">{{busy?t('p.a0bacec44f47'):t('p.bc87a4121a08')}}</button></div></header>
 <div v-if="pagesEnabled" class="analytics-source">
  <button :aria-pressed="!website" @click="switchView(false)">{{ t('pages.platform') }}</button>
  <button :aria-pressed="website" @click="switchView(true)">{{ t('pages.site') }}</button>
 </div>
 <p v-if="error" role="alert" class="banner warn">{{error}}</p>
 <template v-if="data">
 <div class="analytics-metrics" :class="{website}">
  <article v-for="[key,title] in metrics" :key="key" class="card">
   <span>{{ title }}</span><b>{{ data[key].toLocaleString() }}</b>
  </article>
 </div>
 <section class="card analytics-chart"><div class="analytics-chart-heading"><h3>{{t('p.4e64c7a5591a')}}</h3><span class="help">{{t(website ? 'pages.trend' : 'p.2f77ed5a9390')}}</span></div><div class="analytics-bars" role="img" :aria-label="t(website ? 'pages.trend' : 'p.5094e5c9cad4') + ' '+trend.map(x=>x.name+' '+x.count).join('，')"><div v-for="item in trend" :key="item.name" class="analytics-day" :title="item.name+'：'+item.count"><div class="analytics-bar" :style="{height:Math.max(1,item.count/max*100)+'%'}"></div></div></div><div class="analytics-axis help"><span>{{trend[0]?.name}}</span><span>{{trend.at(-1)?.name}}</span></div><details><summary>{{t('p.c3e146894c67')}}</summary><table><thead><tr><th>{{t(website ? 'pages.date' : 'p.88c60a44e2fc')}}</th><th>{{website ? uv : pv}}</th></tr></thead><tbody><tr v-for="item in trend" :key="item.name"><td>{{item.name}}</td><td>{{item.count}}</td></tr></tbody></table></details></section>
 <section v-if="website" class="card analytics-devices">
  <h3>{{ t('pages.devices') }}</h3>
  <table v-if="data.devices.length">
   <thead><tr><th v-for="key in ['device','views','downloaders','rate']" :key="key">{{ t('pages.'+key) }}</th></tr></thead>
   <tbody><tr v-for="row in data.devices" :key="row.model">
    <td>{{ deviceNames[row.model] }}</td><td>{{ row.visitors }}</td><td>{{ row.downloaders }}</td>
    <td>{{ (100 * row.downloaders / row.visitors).toFixed(1) }}%</td>
   </tr></tbody>
  </table>
  <p v-else class="analytics-empty help">{{t('p.d82eadffb8c6')}}</p>
 </section>
 <div class="analytics-breakdowns"><section v-for="[key,title,hint] in (website ? websiteGroups : platformGroups)" :key="key" class="card"><header><h3>{{title}}</h3><p class="help">{{hint}}</p></header><ul v-if="data[key].length"><li v-for="row in data[key]" :key="row.name"><div class="analytics-row-fill" :style="{width:width(data[key],row.count)}"></div><span>{{rowName(key,row.name)}}</span><b>{{row.count.toLocaleString()}}</b></li></ul><p v-else class="analytics-empty help">{{t('p.d82eadffb8c6')}}</p></section></div>
 <p class="help analytics-note">{{t(website ? 'pages.note' : 'p.c1de5f5e31a8')}} <a v-if="website" href="https://db-ip.com" target="_blank" rel="noopener noreferrer">IP Geolocation by DB-IP</a></p>
 </template><p v-else-if="!error" role="status" class="help">{{t('p.76d0853695be')}}</p>
</section>
</template>
<style scoped>
.analytics{margin:24px 0 32px}.analytics-heading,.analytics-filters,.analytics-chart-heading{display:flex;align-items:center;justify-content:space-between;gap:16px}.analytics-heading{margin-bottom:20px}.analytics-heading h2{margin:6px 0}.analytics-filters label{display:flex;align-items:center;gap:10px;white-space:nowrap}.analytics-metrics{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px}.analytics-metrics article{display:grid;gap:16px;padding:20px}.analytics-metrics span{font-size:13px;color:var(--muted)}.analytics-metrics b{font-size:30px;font-weight:600;font-variant-numeric:tabular-nums}.analytics-chart{margin:16px 0;padding:24px}.analytics h3{font-size:15px;margin:0}.analytics-bars{height:140px;display:flex;gap:4px;align-items:flex-end;margin-top:28px}.analytics-day{height:100%;flex:1;display:flex;align-items:flex-end;min-width:0}.analytics-bar{width:100%;background:var(--accent);border-radius:3px 3px 0 0;min-height:1px;opacity:.8}.analytics-day:hover .analytics-bar{opacity:1}.analytics-axis{display:flex;justify-content:space-between;margin:12px 0}.analytics details{margin-top:20px;font-size:12px}.analytics summary{cursor:pointer;color:var(--muted)}.analytics table{width:100%;text-align:left;margin-top:12px}.analytics-breakdowns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.analytics-breakdowns section{padding:20px;min-width:0}.analytics-breakdowns header{margin-bottom:16px}.analytics-breakdowns header p{margin-top:6px}.analytics-breakdowns ul{list-style:none;padding:0;margin:0;display:grid;gap:6px}.analytics-breakdowns li{position:relative;display:flex;justify-content:space-between;padding:9px 12px;gap:12px;font-size:13px;isolation:isolate}.analytics-row-fill{position:absolute;inset:0 auto 0 0;background:var(--accent-soft);border-radius:4px;z-index:-1}.analytics-breakdowns li span{overflow-wrap:anywhere}.analytics-empty{padding:20px 0}.analytics-note{margin-top:20px;line-height:1.8}
@media(max-width:800px){.analytics-heading{align-items:flex-start;flex-direction:column}.analytics-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.analytics-metrics article:last-child{grid-column:1/-1}.analytics-breakdowns{grid-template-columns:1fr}.analytics-filters{width:100%;justify-content:space-between}.analytics-filters label{font-size:13px}.analytics-chart{padding:18px}.analytics-bars{gap:2px}}
.analytics-source{display:flex;gap:8px;margin-bottom:16px}
.analytics-source button[aria-pressed=true]{background:var(--accent-soft);color:var(--accent);border-color:var(--accent)}
.analytics-devices{padding:20px;margin-bottom:16px;font-size:14px;font-variant-numeric:tabular-nums}
.analytics-devices :is(th,td){text-align:right;padding:8px 0}
.analytics-devices :is(th,td):first-child{text-align:left}
.analytics-devices th{color:var(--muted);font-weight:500}
@media(min-width:801px){.analytics-metrics.website{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(min-width:1180px){.analytics-metrics.website{grid-template-columns:repeat(6,minmax(0,1fr))}}
@media(max-width:800px){.analytics-metrics.website article:last-child{grid-column:auto}.analytics-devices{font-size:12px;padding:12px}.analytics-devices th{max-width:5em}}
</style>
