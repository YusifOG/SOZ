export const guideSource='https://files.peacecorps.gov/multimedia/audio/languagelessons/azerbaijan/AZ_Azerbaijan_Language_Lessons.pdf';
export const guideGroups=[
 {id:'greetings',title:'Salamlaşma və sağollaşma',pages:[7,8],note:'«Good evening» görüşəndə, «Good night» isə adətən ayrılarkən və ya yatmazdan əvvəl deyilir.',ids:['p001','p002','p003','p004','p007','p151']},
 {id:'introductions',title:'Özünü təqdim etmək',pages:[7,10],note:'Peşəni soruşmaq üçün «What do you do for work?» təbii ifadədir. Mənbədəki «What are you?» sualını bu məqsədlə işlətməyin.',ids:['p043','p044','p045','p049','p052','p186']},
 {id:'politeness',title:'Nəzakətli xahişlər',pages:[11,15],note:'«Please» xahişi yumşaldır. «Could you…?» nəzakətli xahiş, «Can I help you?» isə kömək təklifidir.',ids:['p031','p033','p085','p086','p187','p188']},
 {id:'needs',title:'Ehtiyaclar və alış-veriş',pages:[13],note:'«I need + isim» bir əşyanın, «I need to + feil» isə hərəkətin lazım olduğunu bildirir.',ids:['p067','p074','p189','p190','p191','p192']},
 {id:'directions',title:'Yol və yer soruşmaq',pages:[15,16],note:'İstiqamət üçün «Turn right», «Turn left» və «Go straight ahead» işlədin. «Where is…?» yer soruşur.',ids:['p087','p101','p102','p103','p193','p194']},
 {id:'home',title:'Evdə və özünü necə hiss etmək',pages:[16],note:'«There is no…» nəyinsə olmadığını bildirir. «I have a stomachache» qarın ağrısıdır; ishal mənasını vermir.',ids:['p195','p196','p197','p198','p199','p200']},
 {id:'language',title:'İngiliscə danışmaq və anlamaq',pages:[15],note:'Bu dərs ingilis dilini öyrənənlər üçün uyğunlaşdırılıb. Təkrar və daha yavaş danışmağı xahiş etmək söhbəti asanlaşdırır.',ids:['p037','p038','p115','p173','p201','p202']},
 {id:'taste',title:'Dadlar və çay',pages:[14],note:'«Strong tea» tünd, «weak tea» açıq çaydır. «Açıq» sözünü burada «open» kimi tərcümə etməyin.',ids:['w1052','w1053','w1054','w1055','w193','w192']}
];
export function guideItems(data,group){const byId=new Map([...data.entries,...data.phrases].map(e=>[e.id,e]));return group.ids.map(id=>{const item=byId.get(id);if(!item)throw new Error(`Missing guide entry ${id}`);return item;});}
