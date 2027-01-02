'use strict';
const $=sel=>document.querySelector(sel);
const $$=sel=>[...document.querySelectorAll(sel)];
const app=$('#app'),modal=$('#modal'),prefs=$('#prefs');
const storage='tribartist-studio-2027-v1';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(storage+k))||f}catch{return f}};
const write=(k,x)=>{try{localStorage.setItem(storage+k,JSON.stringify(x));return true}catch{return false}};
const fresh=TribMemory.fresh;
let s=TribMemory.read();
let screen='home',current='',edit=null,actionId=s.lastAid||'',toastId,setting=read('prefs',{}),prior=null;
function notify(msg){const n=$('#notice');n.textContent=msg;clearTimeout(toastId);toastId=setTimeout(()=>n.textContent='',3600)}
const esc=x=>String(x??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]));
const paths={
 wave:'M280.46-268.33v-423.58q0-13.71 9.51-23.17t23.53-9.46q14.02 0 23.36 9.46t9.34 23.17v423.58q0 13.95-9.52 23.41-9.51 9.46-23.53 9.46-14.02 0-23.36-9.46-9.33-9.46-9.33-23.41Zm166.91 161.68v-746.7q0-13.94 9.51-23.41 9.51-9.46 23.3-9.46 13.78 0 23.11 9.46 9.34 9.47 9.34 23.41v746.7q0 13.94-9.51 23.29-9.51 9.34-23.3 9.34-13.78 0-23.11-9.34-9.34-9.35-9.34-23.29ZM114.02-430.24V-530q0-13.95 9.51-23.29 9.52-9.34 23.42-9.34 13.9 0 23.23 9.46 9.34 9.46 9.34 23.41V-430q0 13.95-9.51 23.29t-23.41 9.34q-13.9 0-23.24-9.46-9.34-9.46-9.34-23.41ZM613.8-268.33v-423.58q0-13.71 9.52-23.17 9.51-9.46 23.53-9.46 14.02 0 23.24 9.46 9.21 9.46 9.21 23.17v423.58q0 13.95-9.39 23.41t-23.41 9.46q-14.02 0-23.36-9.46t-9.34-23.41Zm166.68-161.91V-530q0-13.95 9.51-23.29t23.53-9.34q14.02 0 23.36 9.46t9.34 23.41V-430q0 13.95-9.51 23.29-9.52 9.34-23.54 9.34t-23.35-9.46q-9.34-9.46-9.34-23.41Z',
 audio:'M403.22-447.74q-30.92-32.87-30.92-79.83v-249.8q0-44.26 31.41-75.48 31.42-31.22 76.29-31.22 44.87 0 76.4 31.22 31.53 31.22 31.53 75.48v249.8q0 46.96-31.01 79.83-31.02 32.87-76.91 32.87-45.88 0-76.79-32.87ZM480-649.09Zm-32.63 507.22v-103.85q-98.63-11-170.69-79.41-72.05-68.41-83.77-168.8-2.24-13.81 7.07-23.73 9.31-9.91 23.42-9.91 14.1 0 23.56 9.84 9.45 9.84 11.93 24.03 12.72 81.72 76.29 133.34 63.56 51.62 144.46 51.62 82.32 0 145.53-51.62 63.22-51.62 76.18-133.34 2.24-14.19 11.87-24.03 9.63-9.84 23.65-9.84 14.02 0 23.12 10.03 9.1 10.03 7.1 23.84-11.96 99.16-83.39 168.07-71.44 68.91-171.07 79.91v103.85q0 13.97-9.46 23.42-9.46 9.45-23.3 9.45-13.83 0-23.16-9.45-9.34-9.45-9.34-23.42Zm61.17-354.22q11.03-13.08 11.03-31.48v-249.77q0-16.22-11.43-27.41-11.43-11.18-28.14-11.18t-28.14 11.18q-11.43 11.19-11.43 27.41v249.77q0 18.4 11.05 31.48Q462.53-483 480.03-483q17.49 0 28.51-13.09Z',
 clip:'m142.15-806.22 58 119q7.73 15.64 22.09 24.32 14.35 8.68 30.91 8.68 32.5 0 49.25-27.34t2.75-56.66l-33-68h89l58 119q7.73 15.64 22.09 24.32 14.35 8.68 30.91 8.68 32.5 0 49.25-27.34t2.75-56.66l-33-68h89l58 119q7.73 15.64 22.09 24.32 14.35 8.68 30.91 8.68 32.5 0 49.25-27.34t2.75-56.66l-33-68h107.7q27.7 0 48.03 20.34 20.34 20.33 20.34 48.03v515.7q0 27.6-20.34 47.86-20.33 20.27-48.03 20.27h-675.7q-27.6 0-47.86-20.03-20.27-20.04-20.27-47.62v-516.18q0-27.7 20.27-48.03 20.26-20.34 47.86-20.34Zm0 220.37v363.7h675.7v-363.7h-675.7Zm0 0v363.7-363.7Z',
 promo:'M858.37-447.37h-92.84q-13.98 0-23.44-9.46t-9.46-23.3q0-13.83 9.5-23.16 9.49-9.34 23.37-9.34h92.87q13.78 0 23.2 9.46 9.43 9.46 9.43 23.3 0 13.83-9.43 23.16-9.42 9.34-23.2 9.34ZM680.41-275.66q8.66-10.73 21.68-12.85 13.02-2.12 24.08 6.36l75.16 55.67q10.71 8.48 12.95 21.5 2.24 13.02-6.36 24.09-8.59 10.96-21.62 13.19-13.02 2.24-24.39-6.55l-75.08-55.6q-10.72-8.48-12.96-21.6-2.24-13.13 6.54-24.21Zm120.92-457.86-72.16 54.67q-11.06 8.48-24.08 6.36-13.02-2.12-21.68-12.85-8.78-10.74-6.66-24.03 2.12-13.3 13.08-21.78l72.39-54.92q11.06-8.47 24.08-6.23 13.03 2.23 21.5 12.95 8.72 10.96 6.48 24.15-2.24 13.2-12.95 21.68ZM199-354.02h-64.5q-27.38-.96-46.44-20.87T69-422.15v-115.7q0-28.21 20.08-48.29t48.29-20.08H313.3l156.68-93.71q17.15-10.2 34.18-.26 17.04 9.95 17.04 29.6v381.18q0 19.65-17.04 29.6-17.03 9.94-34.18-.26L313.3-354.02h-44.97v125.45q0 14.67-9.99 24.61-10 9.94-24.73 9.94-14.74 0-24.68-9.94-9.93-9.94-9.93-24.61v-125.45Zm253.83 4.43v-260.82l-121.85 72.56H137.37v115.7h193.61l121.85 72.56Zm108.37 9.57v-280.2q29.63 24.72 47.56 61.01 17.94 36.3 17.94 79.21t-17.89 79.18q-17.89 36.27-47.61 60.8ZM295.22-480Z',
 check:'m378-338.22 359.89-359.65q10.2-10.2 24.49-10.2t24.49 10.2q10.2 10.2 10.2 24.49t-10.2 24.49L402.11-264.37q-10.2 10.2-24.11 10.2t-24.11-10.2L172.37-445.89q-10.2-10.2-9.82-24.49.38-14.29 10.58-24.49t24.49-10.2q14.29 0 24.49 10.2L378-338.22Z',
 ok:'M480-74.02q-86.2 0-160.39-30.98-74.2-30.98-128.91-85.7-54.72-54.71-85.7-128.91Q74.02-393.8 74.02-480q0-85.43 30.98-159.51 30.98-74.08 85.7-128.91 54.71-54.84 128.91-86.32Q393.8-886.22 480-886.22q58.57 0 114.01 16.79 55.45 16.78 104.49 49.34 12.43 7 15.41 20.68 2.98 13.67-5.74 24.87-8.71 11.43-22.51 13.27-13.79 1.84-26.46-5.16-39.85-25.33-85.46-38.37-45.61-13.05-93.74-13.05-144.04 0-240.95 96.78-96.9 96.79-96.9 241.07 0 144.28 96.9 241.07 96.91 96.78 240.95 96.78 143.8 0 240.83-96.67 97.02-96.66 97.02-240.46 0-17.57-1.38-34.13-1.38-16.57-5.14-32.37-2-14.92 5.07-27.11 7.08-12.2 20.99-14.44 14.68-3.24 26.99 5.34 12.32 8.58 14.32 23.25 3.52 18.81 5.52 38.49 2 19.68 2 40.25 0 86.2-31.48 160.39-31.48 74.2-86.32 128.91-54.83 54.72-128.91 85.7Q565.43-74.02 480-74.02Zm-59.48-321.2L811.57-786.5q10.19-9.96 24.63-9.96 14.43 0 25.39 9.96 10.95 11.2 10.95 25.63 0 14.44-10.95 25.39L444.63-318.52q-10.43 10.19-24.23 10.19-13.79 0-23.99-10.19L277.04-438.89q-9.95-9.96-9.45-24.77.5-14.82 10.57-24.89 10.08-10.08 25.01-10.08 14.94 0 24.9 9.96l92.45 93.45Z',
 clock:'M515.63-493.54v-165.87q0-14.12-9.29-23.38-9.28-9.25-23.29-9.25t-23.34 9.25q-9.34 9.26-9.34 23.38v178.93q0 6.72 2.24 12.4 2.24 5.69 6.72 11.23l141.13 146.13Q610.48-300 624.9-300.5q14.43-.5 24.38-10.22 9.96-9.71 9.96-23.91t-9.96-24.15L515.63-493.54Zm-35.6 419.52q-83.46 0-157.51-31.95-74.05-31.94-129.32-87.21-55.28-55.26-87.23-129.3-31.95-74.03-31.95-157.49 0-83.46 32-157.54 32-74.07 87.2-129.27 55.2-55.2 129.25-87.32 74.05-32.12 157.53-32.12t157.53 32.12q74.05 32.12 129.25 87.32 55.2 55.2 87.32 129.25 32.12 74.05 32.12 157.53T854.1-322.47q-32.12 74.05-87.32 129.25-55.2 55.2-129.24 87.2t-157.51 32ZM480-480Zm-.12 337.85q139.16 0 238.57-99.17 99.4-99.16 99.4-238.56t-99.37-238.69Q619.11-817.85 480-817.85q-139.28 0-238.57 99.26-99.28 99.25-99.28 238.59 0 139.52 99.28 238.68 99.28 99.17 238.45 99.17Z',
 cal:'M182.15-74.02q-27.6 0-47.86-20.27-20.27-20.26-20.27-47.86v-615.7q0-27.7 20.27-48.03 20.26-20.34 47.86-20.34H245v-25.85q0-14.35 9.76-24.25 9.77-9.9 24.46-9.9 14.68 0 24.77 9.9 10.08 9.9 10.08 24.25v25.85h331.86v-25.85q0-14.35 9.77-24.25 9.76-9.9 24.45-9.9t24.77 9.9q10.08 9.9 10.08 24.25v25.85h62.85q27.7 0 48.03 20.34 20.34 20.33 20.34 48.03v615.7q0 27.6-20.34 47.86-20.33 20.27-48.03 20.27h-595.7Zm0-68.13h595.7V-570h-595.7v427.85Zm0-487.85h595.7v-127.85h-595.7V-630Zm0 0v-127.85V-630Zm297.88 231.43q-17.6 0-29.53-11.95t-11.93-29.45q0-17.51 11.9-29.49 11.91-11.97 29.5-11.97 17.6 0 29.53 11.95t11.93 29.45q0 17.51-11.9 29.49-11.91 11.97-29.5 11.97Zm-189.49-11.95q-11.97-11.95-11.97-29.45 0-17.51 11.95-29.49 11.95-11.97 29.45-11.97 17.51 0 29.49 11.95 11.97 11.95 11.97 29.45 0 17.51-11.95 29.49-11.95 11.97-29.45 11.97-17.51 0-29.49-11.95Zm349.49 11.95q-17.27 0-29.37-11.95-12.09-11.95-12.09-29.45 0-17.51 12.07-29.49 12.07-11.97 29.45-11.97 17.39 0 29.37 11.95 11.97 11.95 11.97 29.45 0 17.51-11.9 29.49-11.91 11.97-29.5 11.97Zm-160 160q-17.6 0-29.53-12.07t-11.93-29.45q0-17.39 11.9-29.37 11.91-11.97 29.5-11.97 17.6 0 29.53 11.9 11.93 11.91 11.93 29.5 0 17.27-11.9 29.37-11.91 12.09-29.5 12.09Zm-189.49-12.07q-11.97-12.07-11.97-29.45 0-17.39 11.95-29.37 11.95-11.97 29.45-11.97 17.51 0 29.49 11.9 11.97 11.91 11.97 29.5 0 17.27-11.95 29.37-11.95 12.09-29.45 12.09-17.51 0-29.49-12.07Zm349.49 12.07q-17.27 0-29.37-12.07-12.09-12.07-12.09-29.45 0-17.39 12.07-29.37 12.07-11.97 29.45-11.97 17.39 0 29.37 11.9 11.97 11.91 11.97 29.5 0 17.27-11.9 29.37-11.91 12.09-29.5 12.09Z',
 info:'M506.29-286.75q9.34-9.38 9.34-23.25v-177.37q0-13.87-9.46-23.25t-23.3-9.38q-13.83 0-23.16 9.38-9.34 9.38-9.34 23.25V-310q0 13.87 9.46 23.25t23.3 9.38q13.83 0 23.16-9.38Zm-.28-313.89q10.58-10.24 10.58-25.36 0-16.24-10.52-26.92-10.51-10.67-26.05-10.67-15.81 0-26.21 10.67-10.4 10.68-10.4 26.8 0 15.27 10.58 25.49 10.58 10.22 26.01 10.22 15.43 0 26.01-10.23ZM480.3-74.02q-84.2 0-158.04-31.88-73.84-31.88-129.16-87.2-55.32-55.32-87.2-129.2-31.88-73.88-31.88-158.17 0-84.28 31.88-158.2 31.88-73.91 87.16-128.74 55.28-54.84 129.18-86.82 73.9-31.99 158.21-31.99 84.3 0 158.25 31.97 73.94 31.97 128.75 86.77 54.82 54.8 86.79 128.88 31.98 74.08 31.98 158.33 0 84.24-31.99 158.07-31.98 73.84-86.82 128.95-54.83 55.1-128.87 87.17Q564.5-74.02 480.3-74.02Zm.2-68.13q140.54 0 238.95-98.75 98.4-98.76 98.4-239.6 0-140.54-98.22-238.95-98.21-98.4-239.75-98.4-140.16 0-238.95 98.22-98.78 98.21-98.78 239.75 0 140.16 98.75 238.95 98.76 98.78 239.6 98.78ZM480-480Z',
 close:'M480-432.26 272.87-225.13q-10.2 10.2-23.87 10.2-13.67 0-23.87-10.2-10.2-10.2-10.2-23.87 0-13.67 10.2-23.87L432.26-480 225.13-687.13q-10.2-10.2-10.2-23.87 0-13.67 10.2-23.87 10.2-10.2 23.87-10.2 13.67 0 23.87 10.2L480-527.74l207.13-207.13q10.2-10.2 23.87-10.2 13.67 0 23.87 10.2 10.2 10.2 10.2 23.87 0 13.67-10.2 23.87L527.74-480l207.13 207.13q10.2 10.2 10.2 23.87 0 13.67-10.2 23.87-10.2 10.2-23.87 10.2-13.67 0-23.87-10.2L480-432.26Z',
 edit:'M181.91-182.15h44.24l459.81-458.81-43.76-44-460.29 459.05v43.76Zm-33.82 68.13q-14.68 0-24.37-9.7-9.7-9.69-9.7-24.37v-76.82q0-13.68 5.6-26.73 5.6-13.06 14.79-22.25l554.13-553.37q8.24-8.48 19.84-13.22t24.08-4.74q11.47 0 22.95 4.74 11.48 4.74 21.2 12.98l51.89 51.17q9.24 9.72 13.48 21.32t4.24 23.31q0 11.72-4.74 23.7-4.74 11.98-12.98 20.46L274.37-134.41q-9.44 9.19-22.37 14.79-12.93 5.6-26.61 5.6h-77.3ZM775.17-732.7l-41.24-41.47 41.24 41.47ZM664.2-663.2l-22-21.76 43.76 44-21.76-22.24Z',
 menu:'M148.09-231.15q-14.43 0-24.25-9.87t-9.82-24.49q0-14.62 9.82-24.32 9.82-9.69 24.25-9.69h663.82q14.43 0 24.37 9.87 9.94 9.87 9.94 24.49t-9.94 24.31q-9.94 9.7-24.37 9.7H148.09Zm0-214.78q-14.43 0-24.25-9.88-9.82-9.87-9.82-24.37 0-14.49 9.82-24.19 9.82-9.7 24.25-9.7h663.82q14.43 0 24.37 9.88 9.94 9.87 9.94 24.37 0 14.49-9.94 24.19-9.94 9.7-24.37 9.7H148.09Zm0-214.55q-14.43 0-24.25-9.87t-9.82-24.49q0-14.62 9.82-24.31 9.82-9.7 24.25-9.7h663.82q14.43 0 24.37 9.87 9.94 9.87 9.94 24.49t-9.94 24.32q-9.94 9.69-24.37 9.69H148.09Z',
 list:'m222.96-304.74 154.89-155.13q10.19-10.2 23.99-9.7 13.79.5 24.62 10.7 9.8 10.2 9.68 23.87-.12 13.67-10.31 23.87l-179 178.76q-10.2 10.2-23.99 10.32-13.8.12-23.99-10.08l-99.76-100Q88.65-342.33 88.65-356q0-13.67 10.44-23.87 10.19-10.2 23.87-9.7 13.67.5 23.87 9.7l76.13 75.13Zm0-320 154.89-155.13q10.19-10.2 23.99-9.7 13.79.5 24.62 10.7 9.8 10.2 9.68 23.87-.12 13.67-10.31 23.87l-179 178.76q-10.2 10.2-23.99 10.32-13.8.12-23.99-10.08l-99.76-100Q88.65-662.33 88.65-676q0-13.67 10.44-23.87 10.19-10.2 23.87-9.7 13.67.5 23.87 9.7l76.13 75.13Zm332.06 338.81q-14.42 0-24.24-9.88-9.82-9.87-9.82-24.37 0-14.49 9.82-24.19 9.82-9.7 24.24-9.7h295.94q14.42 0 24.24 9.88 9.82 9.87 9.82 24.37 0 14.49-9.82 24.19-9.82 9.7-24.24 9.7H555.02Zm0-320q-14.42 0-24.24-9.88-9.82-9.87-9.82-24.37 0-14.49 9.82-24.19 9.82-9.7 24.24-9.7h295.94q14.42 0 24.24 9.88 9.82 9.87 9.82 24.37 0 14.49-9.82 24.19-9.82 9.7-24.24 9.7H555.02Z',
 disc:'M480-316q70 0 120-47.5T650-480q0-71-49.5-120.5T480-650q-69 0-116.5 50T316-480q0 69 47.5 116.5T480-316Zm-28.5-135.5Q440-463 440-480t11.5-28.5Q463-520 480-520t28.5 11.5Q520-497 520-480t-11.5 28.5Q497-440 480-440t-28.5-11.5Zm28.53 377.48q-83.46 0-157.54-31.88-74.07-31.88-129.39-87.2-55.32-55.32-87.2-129.36-31.88-74.04-31.88-157.51 0-84.46 31.88-158.54 31.88-74.07 87.16-128.9 55.28-54.84 129.34-86.82 74.06-31.99 157.55-31.99 84.48 0 158.59 31.97 74.1 31.97 128.91 86.77 54.82 54.8 86.79 128.88 31.98 74.08 31.98 158.6 0 83.5-31.99 157.57-31.98 74.07-86.82 129.36-54.83 55.29-128.87 87.17-74.04 31.88-158.51 31.88Zm-.03-68.13q141.04 0 239.45-98.75 98.4-98.76 98.4-239.1 0-141.04-98.4-239.45-98.41-98.4-239.57-98.4-140.16 0-238.95 98.4-98.78 98.41-98.78 239.57 0 140.16 98.75 238.95 98.76 98.78 239.1 98.78ZM480-480Z',
 exit:'M182.15-114.02q-27.58 0-47.86-20.27-20.27-20.28-20.27-47.86v-595.7q0-27.58 20.27-47.98 20.28-20.39 47.86-20.39h264.22q14.42 0 24.24 9.99 9.82 9.99 9.82 24.49 0 14.5-9.82 24.2-9.82 9.69-24.24 9.69H182.15v595.7h264.22q14.42 0 24.24 9.87 9.82 9.87 9.82 24.37 0 14.5-9.82 24.19-9.82 9.7-24.24 9.7H182.15Zm533.52-331.91H392.63q-14.42 0-24.24-9.88-9.82-9.87-9.82-24.37 0-14.49 9.82-24.19 9.82-9.7 24.24-9.7h321.04L636.74-591q-10.2-10.2-9.7-23.99t10.7-23.99q10.19-10.19 24.25-10.07 14.05.12 24.49 10.31l135.87 135.87q9.95 10.2 9.95 23.87 0 13.67-9.95 23.87L687.48-320.26q-10 10.19-23.77 9.81-13.78-.38-24.36-10.57-9.81-10.2-9.93-24.37-.12-14.18 10.32-24.37l75.93-76.17Z'
};
const ico=(kind,size=22)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 -960 960 960" fill="currentColor"><path d="${paths[kind]}"/></svg>`;
const btn=(a,t,c='text',extra='')=>`<button type="button" class="${c}" data-act="${a}" ${extra}>${t}</button>`;
const link=(url,txt)=>`<a class="source" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(txt)}</a>`;
const closeBtn=btn('close',ico('close'),'round','aria-label="Fermer"');
const brand=()=>'<a href="./" class="brand" aria-label="Accueil Tribartist">tribartist</a>';
const aa=btn('prefs','Aa','round aa','aria-label="Réglages de lecture" aria-haspopup="dialog"');
function header(){
 return `<header class="bar wrap">${brand()}<div class="tools"><a class="ep-account" href="espace.html">Mon espace</a>${aa}</div></header>`;
}
function shell(body,kind){
 return `${header()}<main id="main" class="inside wrap ${kind}"><div class="content">${body}</div></main>
 <footer class="wrap footer"><a class="ep-account" href="/cgv">Conditions de vente</a><span>Bilan au ${REF.split("-").reverse().join("/")}</span></footer>`;
}
function modalOpen(title,html){
 modal.innerHTML=`<div class="between"><h2 id="modalTitle">${title}</h2>${closeBtn}</div>${html}`;
 if(!modal.open)modal.showModal(); modal.scrollTop=0;
}
function preferences(){
 document.documentElement.style.fontSize=(setting.size||100)+'%';
 $('#size').value=setting.size||100;
 for(const n of ['contrast','airy','still']){
  document.body.classList.toggle(n,!!setting[n]);$('#'+n).checked=!!setting[n];
 }
}
prefs.onchange=()=>{setting.size=$('#size').value; for(const n of ['contrast','airy','still'])setting[n]=$('#'+n).checked;write('prefs',setting);preferences()};
prefs.querySelector('.close').onclick=$('#prefdone').onclick=()=>prefs.close();
$('#prefreset').onclick=()=>{setting={};write('prefs',setting);preferences()};
for(const d of [prefs,modal])d.onclick=e=>{if(e.target===d&&!(e.clientX>d.getBoundingClientRect().left&&e.clientX<d.getBoundingClientRect().right&&e.clientY>d.getBoundingClientRect().top&&e.clientY<d.getBoundingClientRect().bottom))d.close()};
preferences();


function question(){
 const q=displayedQuestions(s.p,s.full).find(x=>x.id===current);
 return `<div class="guide"><header>${btn('back','Retour','prev')}<span class="wordmark">tribartist</span>${aa}</header>
 <main id="main"><section class="slide"><h1 id="question">${esc(q.title)}</h1>${q.hint?'<p class="prompt" id="precision">'+esc(q.hint)+'</p>':''}
 <div id="answer" role="group" aria-labelledby="question" ${q.hint?'aria-describedby="precision"':''}>${controls(q,s.p[current])}</div>
 </section></main></div>`;
}

'use strict';
const UNKNOWN='unknown';
const expenditure=[['audio','Enregistrement'],['clip','Clip vidéo'],['promo','Promotion']];
const optUnknown=['unknown','Je ne sais pas'];
const yn=[['yes','Oui'],['no','Non'],optUnknown];
const has=(p,x)=>p.expenses?.includes(x);
const exact=d=>/^\d{4}-\d\d-\d\d$/.test(d);
const validMonth=d=>/^\d{4}-\d\d$/.test(d);
const iso=d=>d.toISOString().slice(0,10);
const stamp=d=>Date.parse(d+'T00:00:00Z');
const days=(b,a)=>Math.round((stamp(b)-stamp(a))/86400000);
function offset(s,m){
 const [y,mo,d]=s.split('-').map(Number);
 return iso(new Date(Date.UTC(y,mo-1+m,Math.min(d,new Date(Date.UTC(y,mo+m,0)).getUTCDate()))));
}
const lower=d=>exact(d)?d:validMonth(d)?d+'-01':null;
const upper=d=>exact(d)?d:validMonth(d)?iso(new Date(stamp(offset(d+'-01',1))-86400000)):null;
const num=n=>typeof n==='number'&&Number.isFinite(n);
const knownDur=d=>num(d)||d==='short'||d==='long';
const longEnough=(d,inclusive=true)=>d==='long'||num(d)&&(inclusive?d>=1200:d>1200);
const durationChoice=d=>!knownDur(d)?d:d===1200?1200:longEnough(d)?'long':'short';
// Les seuils de trois et cinq titres suffisent au calcul. Ne jamais présenter
// le minimum d’une tranche comme le nombre de titres déclaré par l’artiste.
const trackOptions=[['oneTwo','1 ou 2 titres'],['threeFour','3 ou 4 titres'],['fivePlus','5 titres ou plus'],optUnknown];
function trackBand(x){return num(x)?x<3?'oneTwo':x<5?'threeFour':'fivePlus':x}

let view,REF='',busy=false;
const displayedQuestions=()=>view.questions,missing=()=>view?.first?{id:view.first}:null;
const snapshot=()=>structuredClone({p:s.p,done:s.done,lastAid:actionId});
const endScreen=()=>s.full?'plan':'results';
const restore=x=>{s.p=structuredClone(x.p);s.done={...x.done};actionId=x.lastAid||''};
const details=(opts={})=>({...snapshot(),project:s.project,revision:s.revision,prior:prior&&{p:prior.p},...opts});
function accept(v){
 view=v;REF=v.day;actionId=v.lastAid||'';
 s={p:v.p,draftDay:v.day,done:v.done||{},full:v.full,step:v.first||(v.full?'plan':'results'),project:v.project,revision:v.revision,original:v.original,lastAid:actionId};
 if(!edit&&!TribMemory.save(s))notify('Le navigateur ne permet pas de garder ce brouillon.');
}
function go(next,id='',push=true){
 const gap=missing();
 if(next==='plan'||next==='results')next=endScreen();
 if(next!=='q'&&gap){next='q';id=gap.id}
 if(next==='q'&&!view.questions.some(q=>q.id===id)){if(gap)id=gap.id;else next=endScreen()}
 screen=next;current=id;
 try{history[push?'pushState':'replaceState']({screen,current,editing:!!edit},'',location.pathname)}catch{}
 render();
}
function render(){
 EpListen.stop();
 if(modal.open)modal.close();if(prefs.open)prefs.close();
 app.innerHTML=screen==='q'?question():screen==='review'?view.review:view.html;
 document.body.classList.toggle('inGuide',screen==='q');
 const label={q:'Écouter la question',results:'Écouter le bilan',plan:'Écouter le dossier',review:'Écouter mes réponses'}[screen];
 EpListen.mount($('#listen'),()=>$('#main').innerText,label);
 document.title=({review:'Tes réponses',q:'Diagnostic de ton EP',results:'Ton bilan gratuit',plan:'Ton plan détaillé'})[screen]+' · Tribartist';
 const title=$('main h1');if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
 window.scrollTo(0,0);
}
function startEdit(k){
 if(!view.questions.some(q=>q.id===k))return;
 edit={snapshot:snapshot(),view,key:k,from:screen};prior=null;
 go('q',k);
}
function cancelEdit(){
 const {key,view:v,from}=edit;edit=null;accept(v);
 go(from==='review'?'review':endScreen(),'',false);
 $('[data-act="edit-'+key+'"]')?.focus();
}
function back(){
 if(busy||backInControl())return;
 try{window.TribStats?.signal('question_back',current)}catch{}
 if(edit){cancelEdit();return}
 const a=view.questions,i=a.findIndex(q=>q.id===current);
 if(i<=0){location.assign('./');return}
 go('q',a[i-1].id,false);
}
async function run(fn){
 if(busy)return;
 busy=true;app.setAttribute('aria-busy','true');
 try{await fn()}catch(e){
  if(e.status===403||e.status===401){
   TribMemory.leave();
   if(view?.full){view=null;app.replaceChildren();s=fresh();edit=prior=null}
  }
  if(view){accept(view);render()}
  modalOpen('Reprise du bilan','<p>'+esc(e.message)+'</p><p><a class="ep-account" href="espace.html">Mon espace</a></p>'+btn('retry','Rouvrir mon bilan','primary'));
 }finally{busy=false;app.removeAttribute('aria-busy')}
}
async function refreshPlan(opts={}){
 const v=await epRequest(s.full?'save':'diagnose',details(opts));accept(v);
 go(v.first?'q':endScreen(),v.first,false);
}
function answer(v){return run(async()=>{
 const old=s.p[current],changed=JSON.stringify(old)!==JSON.stringify(v);
 if(current==='expenses'&&v.includes('promo')&&s.p.release==='released')delete s.p.release;
 if(changed&&current==='structure'){
  for(const k of ['created','autoprod','catalog','previous','distribution','dept','region'])if(!s.full||k!=='region')delete s.p[k];
 }
 if(changed&&current==='teaser')delete s.p.quote;
 if(changed&&current==='shoot'){delete s.p.shootDate;delete s.p.broadcast}
 if(changed&&current==='region')delete s.p.dept;
 s.p[current]=v;
 if(edit)prior=edit.snapshot;
 const res=await epRequest(s.full?'save':'diagnose',details());
 try{window.TribStats?.signal('question_answered',current)}catch{}
 const wasEditing=!!edit;if(!res.first)edit=null;
 accept(res);go(res.first?'q':endScreen(),res.first,!wasEditing);
})}
function pay(){return run(async()=>{
 if(s.full||!view.kind||view.first)return;
 const button=app.querySelector('[data-act="pay"]');
 if(button){button.disabled=true;button.textContent='Ouverture de Stripe…'}
 try{
  const checkout=await epRequest('checkout',{p:s.p,day:REF,kind:view.kind});
  if(checkout.full){TribMemory.eraseDraft();accept(checkout);go('plan','',false);return}
  try{await window.TribStats?.opened(checkout.url)}catch{}
  location.assign(checkout.url);
 }catch(e){try{window.TribStats?.signal('checkout_error')}catch{}throw e}
})}
function begin(){return run(async()=>{
 const params=new URLSearchParams(location.search);
 const returned=TribPay.returned();
 const selected=params.get('projet');
 let v;
 if(TribPay.pending()){
  const plan=await TribPay.recover();
  if(plan){TribMemory.eraseDraft();if(!selected||plan.project===selected)v=plan}
 }
 if(params.has('nouveau')&&!v){TribMemory.leave();TribMemory.eraseDraft()}
 s=TribMemory.read();edit=prior=null;
 if(!v&&(selected||s.project))v=await epRequest('open',{project:selected||s.project});
 if(!v){
  const ids=(params.get('choix')||'').split(',');
  const choices=expenditure.map(([id])=>id).filter(id=>ids.includes(id));
  if(!s.p.expenses?.length&&choices.length)s.p.expenses=choices;
  let old;
  try{if(!s.p.expenses?.length&&!params.has('nouveau')&&!localStorage.getItem('trib-v11:migrated'))old=JSON.parse(localStorage.getItem('trib-profil'))}catch{}
  if(!old?.version&&old?.finance?.length){
   try{v=await epRequest('import',{profile:old})}
   catch(e){if(![400,404,413,422].includes(e.status))throw e}
  }
  if(!v)v=await epRequest('diagnose',{p:s.p,draftDay:s.draftDay});
  try{localStorage.setItem('trib-v11:migrated','1')}catch{}
 }
 accept(v);go(v.first?'q':endScreen(),v.first,false);
 if(returned==='cancelled')notify('Paiement annulé. Ton bilan est conservé.');
})}
document.addEventListener('change',e=>{
 const t=e.target;
 if(handleControlChange(t))return;
 if(t.dataset.task&&s.full){
  const task=t.dataset.task,checked=t.checked;
  if(busy){t.checked=!checked;notify('Sauvegarde en cours.');return}
  run(async()=>{s.done[task]=checked;const v=await epRequest('save',details());accept(v);});
 }
 if(t.id==='chooseAid'&&s.full){actionId=t.value;prior=null;run(()=>refreshPlan())}
});

document.addEventListener('submit',e=>{
 if(e.target.matches('form[data-control]')){e.preventDefault();handleControlSubmit(e.target);if(e.target.querySelector('[aria-invalid=true]'))try{window.TribStats?.signal('question_error',current)}catch{}}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
 const a=b.dataset.act;
 if(busy)return;
 if(a==='retry')return location.replace('/projet.html');
 if(screen==='q'&&handleControlClick(b))return;
 if(a==='prefs')return prefs.showModal();
 if(a==='close')return modal.close();
 if(a==='back')return back();
 if(a==='review')return go('review');
 if(a.startsWith('edit-'))return startEdit(a.slice(5));
 if(a==='finish')return go(endScreen(),'',false);
 if(a==='undo'&&prior){restore(prior);prior=null;return run(()=>refreshPlan({undo:true}))}
 if(a==='reloadPlan'&&s.full)return go('plan','',false);
 if(a==='pay')return pay();
 if(a==='restore'&&s.full&&s.original){
  prior=snapshot();s.p=structuredClone(s.original);return run(()=>refreshPlan());
 }
 if(a==='print'&&s.full)return window.print();
});
let openForPrint=[];
window.addEventListener('beforeprint',()=>{
 openForPrint=$$('.dossier details:not([open]),.reviewed:not([open])');
 for(const el of openForPrint)el.open=true;
});
window.addEventListener('afterprint',()=>{
 for(const el of openForPrint)el.open=false;
 openForPrint=[];
});
window.onpopstate=e=>{
 if(!view||busy)return;
 if(edit){cancelEdit();return}
 prior=null;
 const route=e.state||{};
 if(s.full)return go(route.screen==='review'?'review':'plan','',false);
 if(route.editing)return go('review','',false);
 if(route.screen==='q'&&!missing()&&route.current&&view.questions.some(q=>q.id===route.current))edit={snapshot:snapshot(),view,key:route.current,from:'results'};
 go(route.screen||endScreen(),route.current||'',false);
};
window.addEventListener('pagehide',()=>{if(s.full){app.replaceChildren();view=null;edit=prior=null}});
window.addEventListener('pageshow',e=>{if(e.persisted)begin()});
window.addEventListener('storage',e=>{
 if(e.key==='trib-account'&&e.newValue!==e.oldValue){
  if(view?.full){view=null;app.replaceChildren();s=fresh();edit=prior=null;location.replace('/espace.html')}
  return;
 }
 if(e.key==='trib-v11:project'&&e.newValue&&e.newValue!==s.project&&TribPay.token())begin();
});
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='visible'&&view&&!edit&&!busy&&screen!=='q')begin();
});
begin();
