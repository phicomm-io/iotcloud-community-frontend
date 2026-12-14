export const HUB_POWER_TTL=15000;
const nonnegative=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0;

export function reportedPowerSample(sample,receivedAt){
 const {watts,age_ms,report_interval_ms}=sample||{};
 const valid=nonnegative(watts)&&Number.isInteger(age_ms)&&nonnegative(age_ms)&&
  Number.isInteger(report_interval_ms)&&report_interval_ms>0&&report_interval_ms<=3600000&&
  age_ms<2*report_interval_ms&&nonnegative(receivedAt);
 return {valid,power_watts:valid?watts:null,receivedAt,age_ms,report_interval_ms};
}

// Older TC1 power.get replies have no validity/age fields. Their receipt is
// still independent from status.get, which contains only the relay snapshot.
export function hubPowerSample(data,receivedAt=Date.now()){
 const age=data?.age_ms===undefined?0:data.age_ms;
 const meter=data?.metering;
 const watts=meter?meter.active_power:data?.power_watts;
 const meterValid=!meter||(meter.valid_fields===undefined?meter.valid!==false:Number.isInteger(meter.valid_fields)&&!!(meter.valid_fields&4));
 const valid=data&&typeof data==='object'&&!Array.isArray(data)&&nonnegative(watts)&&meterValid&&
  nonnegative(receivedAt)&&nonnegative(age)&&age<HUB_POWER_TTL&&
  ['valid','power_valid','sensor_valid','meter_valid'].every(key=>data[key]===undefined||data[key]===true);
 if(data&&Object.hasOwn(data,'power_sample'))return {
  ...reportedPowerSample(data.power_sample,receivedAt),
  energy_kwh:nonnegative(data.energy_kwh)?data.energy_kwh:meter?.energy_kwh??null,
  ...(meter?{metering:{...meter},meterAge:age}:{})
 };
 return {valid:!!valid,power_watts:nonnegative(watts)?watts:null,
  energy_kwh:nonnegative(data?.energy_kwh)?data.energy_kwh:meter?.energy_kwh??null,
  ...(meter?{metering:{...meter}}:{}),receivedAt,age_ms:age};
}

export function hubMeterFresh(sample,now=Date.now()){
 const elapsed=now-sample?.receivedAt;
 const age=sample?.meterAge??sample?.age_ms;
 return nonnegative(elapsed)&&nonnegative(age)&&elapsed+age<HUB_POWER_TTL;
}

export function hubPowerReading(state={},now=Date.now()){
 if(!state.reportedPower&&!Object.hasOwn(state,'hubPower')){
  const value=state.power_watts??state.power;
  // S30's `power` is the relay state, not a measurement.
  return typeof value==='boolean'?null:value;
 }
 const sample=state.reportedPower||state.hubPower;
 if(sample?.valid!==true||!nonnegative(sample.power_watts))return null;
 if(sample.report_interval_ms===undefined)return hubMeterFresh(sample,now)?sample.power_watts:null;
 const elapsed=now-sample.receivedAt;
 return nonnegative(elapsed)&&elapsed+sample.age_ms<2*sample.report_interval_ms?sample.power_watts:null;
}
