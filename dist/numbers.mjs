// Cardinal numbers only. Keep display and speech on the same regional form.
const enSmall=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const enTens=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
const azSmall=['sıfır','bir','iki','üç','dörd','beş','altı','yeddi','səkkiz','doqquz'];
const azTens=['','on','iyirmi','otuz','qırx','əlli','altmış','yetmiş','səksən','doxsan'];
export const MAX_NUMBER=1_000_000;
function checkNumber(value){if(!Number.isInteger(value)||value<1||value>MAX_NUMBER)throw new RangeError('Use a whole number from 1 to 1,000,000.');}
export function parseLearningNumber(value){
 const raw=String(value??'').trim().replace(/[\u00a0\u202f]/g,' ');
 // Grouped input must have complete groups of three; 1.5 and 1,5 are not 15.
 if(!/^(?:\d{1,7}|\d{1,3}(?:,\d{3})+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?: \d{3})+)$/.test(raw))return null;
 const valueNumber=Number(raw.replace(/[, .]/g,''));
 return Number.isInteger(valueNumber)&&valueNumber>=1&&valueNumber<=MAX_NUMBER?valueNumber:null;
}
export function numberToEnglish(value,accent='en-US'){
 checkNumber(value);
 const british=accent==='en-GB';
 function belowThousand(n){
  if(n<20)return enSmall[n];
  if(n<100)return enTens[Math.floor(n/10)]+(n%10?'-'+enSmall[n%10]:'');
  return enSmall[Math.floor(n/100)]+' hundred'+(n%100?(british?' and ':' ')+belowThousand(n%100):'');
 }
 if(value===MAX_NUMBER)return 'one million';
 if(value<1000)return belowThousand(value);
 const rest=value%1000;
 return belowThousand(Math.floor(value/1000))+' thousand'+(rest?(british&&rest<100?' and ':' ')+belowThousand(rest):'');
}
export function numberToAzerbaijani(value){
 checkNumber(value);
 function belowThousand(n){
  if(n<10)return azSmall[n];
  if(n<100)return azTens[Math.floor(n/10)]+(n%10?' '+azSmall[n%10]:'');
  return (n<200?'':azSmall[Math.floor(n/100)]+' ')+'yüz'+(n%100?' '+belowThousand(n%100):'');
 }
 if(value===MAX_NUMBER)return 'bir milyon';
 if(value<1000)return belowThousand(value);
 const thousands=Math.floor(value/1000),rest=value%1000;
 return (thousands===1?'':belowThousand(thousands)+' ')+'min'+(rest?' '+belowThousand(rest):'');
}
export const numberGroups=[
 {id:'basics',az:'1–20 · İlk saylar',values:Array.from({length:20},(_,i)=>i+1)},
 {id:'tens',az:'20–100 · Onluqlar',values:Array.from({length:9},(_,i)=>(i+2)*10)},
 {id:'hundreds',az:'100–900 · Yüzlüklər',values:Array.from({length:9},(_,i)=>(i+1)*100)},
 {id:'large',az:'1 000–1 000 000 · Böyük saylar',values:[1000,2000,5000,10000,20000,50000,100000,200000,500000,1000000]},
 {id:'mixed',az:'Qarışıq nümunələr',values:[21,35,48,99,101,256,999,1001,1010,1100,12345,100001,999999]}
];
export const formatNumber=value=>String(value).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
