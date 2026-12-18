// Small, local SVG scenes. Only these constants are rendered as markup.
// The shared paints, leaf and shadow live in quiz.html.
(() => {
  'use strict';
  const milk='url(#nb-cup)', honey='url(#nb-gold)', ruby='url(#nb-tangerine)',
    mint='url(#nb-mint)', sky='url(#nb-glass)', leaf='url(#nb-leaf)', tea='url(#nb-tea)',
    pink='url(#nb-pink)', plum='url(#nb-plum)', wood='url(#nb-wood)', ink='#146451', cream='#fff7da';
  const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>';
  // SVG gradients have no bounding box on horizontal/vertical strokes.
  const solid = new Map([[milk,'#fff6dc'],[honey,'#ffce54'],[ruby,'#ff8057'],[mint,'#7cd9a5'],[sky,'#afdefe'],[pink,'#ffadb3'],[leaf,'#a2d749'],[wood,'#d4944e']]);
  const line=(d,c,w=4)=>'<path d="'+d+'" fill="none" stroke="'+(solid.get(c)||c)+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
  const box=(x,y,w,h,r,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
  const oval=(x,y,r,h,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+h+'" fill="'+c+'"/>';
  const dot=(x,y,r,c)=>oval(x,y,r,r,c);
  const group=(t,body,cls='')=>'<g class="'+cls+'" transform="'+t+'">'+body+'</g>';
  const turn=(deg,body,x=90,y=90)=>group('rotate('+deg+' '+x+' '+y+')',body);
  const twig=(x,y,a,s=1)=>'<use href="#nb-twig" transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')"/>';
  const sprigs=(x,y,s=1)=>group('translate('+x+' '+y+') scale('+s+')',twig(0,0,-56,.8)+twig(0,0,32));
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const pulse=art=>group('',art,'art-pulse');
  const bob=art=>group('',art,'art-bob');
  const tick=line('M76 88l10 10 20-23',ink,8);
  const cross=c=>box(82,63,16,46,4,c)+box(67,78,46,16,4,c);
  const note=(x,y,c)=>line('M'+x+' '+y+'v-26l21-5v24',c,5)+oval(x-5,y,8,6,c)+oval(x+16,y-6,8,6,c);
  const ring=(x,y,r,c,w=3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+(solid.get(c)||c)+'" stroke-width="'+w+'"/>';
  const dash=(x,y)=>line('M'+x+' '+y+'h43','#709585',5);
  const steam=group('',repeat(3,i=>'<path class="nb-steam" d="M'+(69+i*19)+' 54q7-10 0-17t2-17" stroke-width="3" stroke-linecap="round" fill="none" stroke="'+cream+'"/>'));
  const plate=oval(88,119,73,28,milk)+oval(88,114,73,26,cream)+oval(88,114,57,18,'#d3d8b8');
  const bowl=path('M24 96q10 57 65 57t67-57Z',mint)+oval(90,96,66,19,milk)+oval(90,95,56,14,'#879d76');
  const pot=path('M55 107h72l-10 43q-27 8-52 0Z',ruby)+box(51,101,80,15,7,honey);
  const shine=(x,y)=>line('M'+x+' '+y+'q0-13 12-16','#fff1c5',5);
  const rice=oval(90,89,52,22,milk)+repeat(15,i=>turn(i*41,oval(53+i%6*14,80+Math.floor(i/6)*9,5,2.6,i%3?'#fffbed':'#e6d5a7'),53+i%6*14,80+Math.floor(i/6)*9));
  const bean=(x,y,angle,c)=>turn(angle,oval(x,y,15,21,c)+line('M'+(x+3)+' '+(y-8)+'q-6 8 0 14','#ffedbd',3.5),x,y);
  const egg=oval(0,0,25,32,milk)+oval(0,0,23,28,'#fffced')+dot(1,4,15,honey)+line('M-8 1q1-5 6-6','#fff4b8',3);
  const leafFood=repeat(5,i=>twig(91,90,i*35-75,.86+i%2*.31));
  const glass=path('M51 43h78l-10 105q-28 10-58 0Z',milk)+oval(90,43,39,8,'#e3efdf');
  const bottle=box(72,26,36,22,3,honey)+path('M71 46q0 8-17 19v71q0 15 15 15h42q15 0 15-15V65q-16-10-17-19Z',milk);
  const rimClock=dot(90,91,59,honey)+dot(90,88,54,milk)+dot(90,88,47,'#fffced')+repeat(12,i=>turn(i*30,line('M90 46v5','#637a6d',3),90,88));
  const hands=line('M90 63v25l21 14',ink,6)+group('',line('M90 88l-13 31','#dc7134',3),'art-second')+dot(90,88,5,honey);
  const shield=path('M90 22Q110 39 144 42q3 89-54 114Q33 130 36 42 69 39 90 22Z',honey)+path('M90 34q18 14 43 17 2 63-43 92Q48 120 47 51 72 48 90 34Z',mint);
  const clipboard=box(36,29,108,124,16,wood)+box(44,37,92,108,9,milk)+box(66,23,48,24,7,mint)+dot(90,25,10,mint)+dot(90,25,4,cream);
  const handle=turn(-41,box(86,115,15,60,6,wood),93,103);
  const heart=path('M90 148C66 132 15 98 27 58 34 30 71 23 90 51c19-28 56-21 63 7 12 40-39 74-63 90Z',ruby)+shine(42,64);
  const scenes = {
    tea: `
      <use href="#nb-twig" transform="translate(131 121) rotate(18) scale(1.45)"/>
      <use href="#nb-twig" transform="translate(136 130) rotate(47) scale(.83)"/>
      <path d="M15 132Q19 155 88 156Q149 155 157 132Z" fill="url(#nb-cup)"/>
      <ellipse cx="86" cy="131" rx="71.5" ry="18.5" fill="#FEF6DC"/>
      <ellipse cx="86" cy="130" rx="64" ry="15.2" fill="url(#nb-cup)" stroke="#DCBF81"/>
      <ellipse cx="84" cy="132" rx="56" ry="14" fill="url(#nb-shadow)"/>
      <path d="M123 85c37-19 39 23-6 29" fill="none" stroke="#9AA383" stroke-width="11"/>
      <path d="M123 82c37-17 39 24-6 29" fill="none" stroke="url(#nb-cup)" stroke-width="10"/>
      <path d="M29 73Q31 127 65 134Q83 139 101 134Q131 124 134 73Z" fill="url(#nb-cup)"/>
      <path d="M30 83c4 25 95 26 103 0" fill="none" stroke="#C2A05A" stroke-width="1.7"/>
      <ellipse cx="81.5" cy="73.5" rx="52.8" ry="17.4" fill="#FFFEED"/>
      <ellipse cx="81" cy="73" rx="48.7" ry="14.5" fill="#C0B899"/>
      <path d="M34 76c7-15 86-15 94 0-9 16-84 16-94 0Z" fill="url(#nb-tea)"/>
      <path d="M45 78q6 5 30 5m39-11q5 0 7 3" stroke="#FFE698" stroke-width="2" fill="none" stroke-linecap="round" opacity=".78"/>
      <g transform="translate(83 124) scale(.41)"><use href="#nb-twig" transform="rotate(-43) scale(.8)"/><use href="#nb-twig" transform="rotate(29)"/></g>
      <g fill="none" stroke="#FCFCD9" stroke-width="3.4" stroke-linecap="round"><path class="nb-steam" d="M68 56C81 40 51 40 65 22"/><path class="nb-steam" d="M85 54C101 33 65 32 86 9"/><path class="nb-steam" d="M103 55C114 42 92 40 102 28"/></g>
      <use href="#nb-twig" transform="translate(118 148) rotate(77) scale(.92)"/><use href="#nb-twig" transform="translate(114 150) rotate(45) scale(.66)"/>`,
    moon: `
      <path d="M103 26C44 24 10 97 57 133c40 29 88 2 99-37-64 27-83-27-53-70Z" fill="#BD7727"/>
      <path d="M104 22C43 18 8 89 54 127c38 31 90 5 102-35-57 25-92-27-52-70Z" fill="url(#nb-gold)"/>
      <path d="M51 55Q64 32 90 29" fill="none" stroke="#FFFBCE" stroke-width="4" stroke-linecap="round"/>
      <path d="m122 30 6 14 15 2-11 11 2 15-13-8-14 7 3-15-10-11 15-2Z" fill="url(#nb-gold)"/>
      <path d="M25 154C5 154 4 127 28 127c1-25 37-31 46-4 13-7 25-3 29 10 21-2 21 21 2 21Z" fill="url(#nb-cup)"/>`,
    shoe: `
      <g transform="rotate(-15 90 116)">
        <path d="M20 114c3-8 10-36 18-49 11-5 18 24 38 16l10-17 29 40c9 11 47 13 45 32L19 125Z" fill="url(#nb-mint)"/>
        <path d="M19 111q44 3 73 13 36 10 68 7l-1 13c-14 10-126-9-143-17Z" fill="url(#nb-cup)"/>
        <path d="M40 88q10 16 22 16l25-17" fill="none" stroke="#FFF2BD" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M97 81 87 88m18 2-11 8m20 2-11 8" fill="none" stroke="#FCFAF0" stroke-width="5" stroke-linecap="round"/>
      </g>
      <path d="M14 57h20m-30 14h21M15 85h9" fill="none" stroke="#D7F98B" stroke-width="4" stroke-linecap="round"/>`,
    screen: `
      <path d="m75 111 32 1 4 23 20 8H51l18-8Z" fill="url(#nb-cup)"/>
      <rect x="26" y="38" width="134" height="88" rx="10" fill="#A9BFA1"/><rect x="23" y="35" width="134" height="88" rx="10" fill="url(#nb-cup)"/>
      <rect x="30" y="42" width="120" height="65" rx="5" fill="url(#nb-glass)"/>
      <path d="m32 100 50-58h30l-56 65H32Z" fill="#FFF" opacity=".2"/>
      <path d="M53 74q36-41 74 0-38 41-74 0Z" fill="#F5FFF9"/><circle cx="90" cy="74" r="17" fill="#135D55"/><circle cx="90" cy="74" r="9" fill="#153A40"/><circle cx="96" cy="67" r="5" fill="white"/>`,
    apple: `
      <path d="M88 64Q72 33 56 35" stroke="#77421A" stroke-width="9" fill="none" stroke-linecap="round"/><use href="#nb-twig" transform="translate(84 53) rotate(47) scale(1.05)"/>
      <path d="M86 57C26 28 8 95 54 145q13 14 32 5 21 9 34-5c47-54 17-121-34-88Z" fill="url(#nb-tangerine)"/>
      <path d="M45 87Q48 65 64 65" fill="none" stroke="#FFE3A8" opacity=".82" stroke-width="7" stroke-linecap="round"/>
      <path d="M102 126 145 82q27 22 7 50-21 28-50-6Z" fill="#CC382F"/>
      <path d="M97 121 141 80q29 16 8 45-21 28-52-4Z" fill="url(#nb-cup)"/><path d="M127 110q10 1 5 7t-5-7" fill="#664125"/>`,
    basket: `
      <path d="M58 74Q49 33 77 32q-1 16-4 44M73 75Q79 19 97 14q5 33-14 63" fill="url(#nb-leaf)"/>
      <path d="m95 95 12-65q24-13 36 11l-26 70" fill="url(#nb-gold)"/>
      <path d="M104 46q11 0 15 6m-18 8q10 0 14 5m-17 8 14 5" stroke="#CF812E" fill="none" stroke-width="6" stroke-linecap="round"/>
      <circle cx="56" cy="81" r="26" fill="url(#nb-tangerine)"/>
      <path d="M23 78h131l-17 72H42Z" fill="url(#nb-cup)"/><rect x="18" y="74" width="141" height="17" rx="7" fill="url(#nb-mint)"/>
      <path d="m53 105 4 26m18-26 1 26m20-26-1 26m21-26-4 26" fill="none" stroke="#7CAE83" stroke-width="9" stroke-linecap="round"/>`,
    sun: `
      <circle cx="82" cy="82" r="41" fill="url(#nb-gold)"/>
      <path d="M82 13v12m0 112v12M14 82h13m109 0h13M33 34l9 9m80 79 9 9M33 131l9-9m80-79 9-9" stroke="#FFDE76" fill="none" stroke-linecap="round" stroke-width="10"/>
      <path d="M54 149C31 149 31 121 55 121q8-30 35-14c12-41 66-29 64 8 25 0 23 34 2 34Z" fill="url(#nb-cup)"/>`,
    clock:line('M59 132l-7 16m70-16 6 16',honey,10)+turn(-34,box(37,19,43,28,14,ruby),59,32)+turn(34,box(100,19,43,28,14,ruby),122,32)+rimClock+hands,
    pillow:turn(-13,path('M28 52Q20 31 46 43q46 13 86 0 28-9 17 13-12 29 0 64 13 25-17 17-50-9-85 0-28 7-19-17 12-40 0-68',sky)+path('M35 52q52 17 108 0-10 37 0 74-51-12-108 0 10-38 0-74',milk)+line('M37 58l15 12m85 49-10-9','#c7c8ad',3))+bob(line('M120 37h18l-18 19h18m5-41h12l-12 13h12',honey,4)),
    dumbbell:turn(-27,box(23,81,134,18,7,milk)+box(29,54,18,73,7,sky)+box(133,54,18,73,7,sky)+box(44,39,24,102,10,mint)+box(112,39,24,102,10,mint)+line('M51 51v38m68-37v24','#bde9b8',3)),
    bicycle:repeat(2,i=>group('translate('+(42+94*i)+' 115)',ring(0,0,31,milk,6)+group('',repeat(4,j=>turn(45*j,line('M-29 0h58','#99cfb9',1.7),0,0)),'art-wheel')))+line('M42 115l27-42h49l-33 42H42m43 0L64 55m72 60L109 43h23',honey,6)+line('M50 55h23',cream,8)+dot(85,115,8,ruby),
    timer:box(77,16,26,19,5,milk)+turn(45,box(115,28,21,14,4,ruby),125,35)+rimClock+path('M90 88V41a47 47 0 0 1 44 64Z',mint)+hands,
    stretch:turn(13,box(22,71,134,64,20,mint)+oval(46,103,26,32,leaf)+oval(46,103,17,23,ink)+oval(46,103,11,16,mint)+box(90,71,16,64,5,honey))+bob(line('M79 44q26-19 55 2m-10 2 12-1-2-12',cream,4)),
    swimming:turn(-12,box(24,50,132,18,9,honey)+repeat(2,i=>group('translate('+(53+i*73)+' 80)',oval(0,0,34,25,milk)+oval(0,0,28,19,sky)+line('M-12 2l10-9','#f0faf5',5))))+repeat(2,i=>line('M22 '+(124+i*17)+'q17-13 34 0t34 0t34 0t34 0',i?sky:cream,6)),
    phone:turn(12,box(51,19,78,136,15,ink)+box(56,24,68,125,11,sky)+box(72,23,36,8,4,ink)+box(78,140,24,3,2,cream)+box(65,51,48,26,10,milk)+box(75,89,42,23,10,mint)+line('M76 64h23m9 36H88',ink,4)),
    eye:oval(90,90,72,40,milk)+path('M17 90q72-95 146 0-73 94-146 0',milk)+dot(90,90,36,mint)+dot(90,90,24,ink)+dot(102,78,9,cream)+line('M90 29v-9m-32 18-7-10m70 9 8-9',honey,5),
    ear:line('M47 80C31 18 123 5 133 61c7 37-28 35-32 70-2 25-48 27-48-6',milk,15)+line('M66 70c5-33 49-26 46-1-2 17-22 15-28 36',honey,9)+bob(note(32,119,cream)),
    headset:line('M32 107V87C32 9 148 9 148 87v20',honey,12)+box(24,85,36,53,12,milk)+box(120,85,36,53,12,milk)+box(46,80,18,63,9,mint)+box(116,80,18,63,9,mint)+bob(note(84,103,honey)),
    tooth:path('M90 40C19 3 23 81 43 99c3 46 19 75 29 29q18-68 36 0c10 46 26 17 29-29 22-31 22-94-47-59Z',milk)+line('M71 51q-16 0-16 16','#ffffff',6)+bob(group('translate(121 4) scale(.43)',cross(honey))),
    brush:turn(21,box(59,30,14,121,7,milk)+box(55,75,22,80,10,mint)+repeat(6,i=>box(66,29+i*6,32-i%2*3,5,2,sky)))+dot(121,69,15,milk)+dot(144,50,8,sky)+dot(120,34,6,cream),
    water:glass+path('M58 72q19-9 33 0t31 0l-7 71q-25 9-50 0Z',sky)+line('M67 63l5 68',cream,3)+bob(dot(101,89,5,cream)+dot(94,111,3,cream)+dot(82,84,4,cream)),
    coffee:plate+line('M118 73q43-17 24 14-7 12-26 14',milk,11)+path('M36 62q0 54 24 61h42q25-4 25-61Z',mint)+oval(81,63,46,13,milk)+oval(81,65,40,10,'#713817')+line('M49 65q9-8 38-6','#e7b671',2.8)+steam+bean(137,132,39,wood),
    juice:glass+path('M58 60h65l-8 83q-25 9-50 0Z',honey)+line('M80 101l15-71 24-17',ruby,6)+dot(129,57,24,honey)+dot(129,57,20,cream)+dot(129,57,16,'#ffbb3a')+repeat(4,i=>turn(i*45,line('M129 40v34',cream,2),129,57)),
    milk:box(47,54,87,98,5,milk)+path('M47 54l19-27h49l19 27Z',sky)+box(66,20,49,9,3,milk)+path('M47 54h59v98H47Z','#fdf9e4')+path('M47 101q15-10 29 0t30 0v51H47Z',sky)+path('M106 54h28v98h-28Z','#90bdcc')+dot(76,81,15,sky)+path('M76 69q-15 20 0 20t0-20Z',cream),
    grain:bowl+rice+turn(27,line('M90 124V17',wood,5)+repeat(5,i=>group('translate(90 '+(25+i*15)+')',turn(-42,oval(-8,-2,6,11,honey),-8,-2)+turn(42,oval(8,-2,6,11,honey),8,-2))),122,104),
    rice:bowl+rice+line('M44 116q44 21 92 0',cream,3)+turn(-38,line('M137 65v85m12-89v85',wood,5),135,139),
    eggs:plate+group('translate(66 91) rotate(-20) scale(1.2)',egg)+group('translate(116 103) rotate(28)',egg),
    greens:bowl+leafFood+dot(63,88,19,ruby)+dot(123,91,15,honey)+sprigs(96,97,.87)+path('M24 95q69 40 132 0-6 59-66 59T24 95Z',milk),
    beans:bowl+repeat(10,i=>bean(49+(i%4)*26+(i>=8?20:0),93-Math.floor(i/4)*20,i*62,[plum,wood,honey,leaf][i%4]))+path('M24 95q69 40 132 0-6 59-66 59T24 95Z',mint),
    nuts:plate+repeat(5,i=>group('translate('+(51+i%3*36+(i>2?14:0))+' '+(i<3?113:81)+') rotate('+(i*53-10)+')',path('M0-29C23-6 22 24 0 24S-23-6 0-29',i%2?honey:wood)+line('M-2-18q-10 23 0 34m4-24 3 14','#f6c384',2))),
    fish:turn(-14,path('M125 87l35-33q-7 30 0 68Z',honey)+path('M62 66l21-30 32 31M79 106l21 32 9-31Z',mint)+path('M14 85Q65 14 141 87 67 164 14 85Z',sky)+path('M16 86q62 25 121 3-73 69-121-3Z',milk)+dot(46,78,6,ink)+line('M61 67q12 18 0 30m20-24q9 8 0 15m19-16q9 8 0 15',ink,3))+bob(dot(30,47,6,sky)+dot(42,26,4,cream)),
    meat:plate+turn(-26,path('M33 77C51 17 161 53 143 88c-7 14-38 12-50 29-28 33-77 3-60-40Z',milk)+path('M39 79C56 24 156 56 138 85c-12 16-37 8-52 29C60 141 24 111 39 79',ruby)+line('M66 61q24 13 28 38M61 106q13-17 40-36',cream,4)),
    bread:plate+turn(-16,box(50,65,87,58,7,wood)+oval(94,62,56,32,wood)+box(56,63,75,54,5,milk)+oval(94,63,49,27,milk)+dot(70,64,5,honey)+dot(107,94,4,wood)+dot(96,56,3,honey)+box(78,66,33,21,4,honey)),
    oil:bottle+box(54,73,72,61,5,honey)+box(54,87,72,33,3,cream)+sprigs(89,115,.56)+twig(123,145,35,1.1),
    salt:turn(17,box(54,45,70,102,20,sky)+box(61,76,56,62,13,milk)+box(56,29,66,27,9,mint)+repeat(4,i=>dot(68+14*i,39,3,ink)))+repeat(9,i=>dot(111+6*i,146-i%3*5,3,cream)),
    sugar:repeat(3,i=>group('translate('+(i===2?90:57+i*63)+' '+(i===2?87:139)+')',box(-28,-44,56,50,4,milk)+path('M-28-43l15-13h50L28-43Z','#fffdf3')+path('M28 5l9-14v-47l-9 13Z','#d2d8c5')+dot(7,-16,3,'#d2d8c5')+dot(-13,-28,2,'#d2d8c5'))),
    label:turn(10,box(42,19,97,132,14,milk)+box(56,33,69,18,5,mint)+repeat(4,i=>line('M58 '+(64+i*13)+'h63','#829a87',3))+repeat(13,i=>box(56+i*5,119,2+i%3,17,0,ink))),
    fridge:box(40,20,101,137,16,sky)+box(39,20,94,135,14,milk)+box(39,68,95,5,2,ink)+line('M53 39v16m0 33v29',mint,8)+turn(12,box(82,85,35,38,3,honey),99,103)+dot(100,88,5,ruby),
    cooking:box(16,84,148,14,7,wood)+path('M32 76h116v52q0 20-24 20H56q-24 0-24-20Z',ruby)+path('M29 77q17-36 122 0Z',milk)+box(28,72,124,8,3,milk)+box(78,53,24,10,5,wood)+line('M45 95v29',cream,3)+steam,
    microwave:box(14,43,152,100,14,milk)+box(24,53,104,77,9,ink)+box(33,62,86,60,7,sky)+oval(76,103,32,6,cream)+dot(147,72,10,honey)+dot(147,105,10,mint)+line('M48 92q6-9 0-17m22 17q6-9 0-17m22 17q6-9 0-17',cream,3),
    herbs:pot+line('M90 103V38',leaf,5)+sprigs(90,65,1.04)+sprigs(90,98,1.39),
    fruit:plate+dot(60,91,34,honey)+dot(113,99,35,ruby)+sprigs(111,70,.72)+shine(38,87)+repeat(4,i=>dot(65+i*11,121-i%2*9,10,plum)),
    heart:pulse(heart+line('M31 88h35l11-20 17 41 13-29 6 8h35',cream,5)),
    artery:turn(-31,box(18,54,144,75,27,ruby)+oval(140,91,29,37,pink)+oval(140,91,21,29,'#a33034')+path('M33 58h98q-17 18-17 41H25Q16 66 33 58','#9b3e32')+repeat(4,i=>turn(i*38,oval(42+i*21,78+i%2*4,12,7,pink),42+i*21,78+i%2*4)))+bob(dot(142,48,9,ruby)),
    pressure:turn(-15,box(24,39,72,99,18,mint)+box(37,44,11,86,4,leaf))+line('M54 130q-9 43 49 18l8-34',cream,5)+box(67,57,86,81,15,milk)+box(75,65,70,44,9,ink)+line('M80 88h12l8-14 11 26 10-20 5 8h13',leaf,3)+dot(110,123,7,ruby),
    glucose:turn(18,box(70,13,27,52,6,cream)+box(47,42,75,114,21,sky)+box(57,56,55,52,8,ink)+path('M84 63Q58 97 84 98t0-35',ruby)+dot(84,131,11,milk))+bob(path('M134 81q-30 40 0 41t0-41',ruby)),
    drop:pulse(path('M90 17Q-13 148 90 157 193 148 90 17Z',ruby)+line('M60 112q-3-23 14-41','#ffdbb6',7)+group('translate(43 40) scale(.65)',cross(cream))),
    lungs:line('M90 22v43l-25 25m25-25 25 25',cream,11)+path('M72 50C46 51 16 102 23 135q2 28 47 4c18-8 1-47 9-65Q84 51 72 50M108 50c26 1 56 52 49 85q-2 28-47 4c-18-8-1-47-9-65q-5-23 7-24',pink)+line('M90 54v15L56 99l-7 19m41-49 34 30 7 19M56 99l-16-1m84 1 16-1',cream,5),
    stomach:path('M65 22h21v34q2 22 17 10c38-26 67 44 24 68-36 22-60-24-77-6l-9 17-19-8q10-42 43-41 24 1 10-16-17-21-10-58',pink)+line('M76 25v21m40 34q15-5 18 13','#ffe3ce',5),
    gut:box(35,40,110,95,27,milk)+line('M42 127V72Q42 48 56 49h67q17 0 17 19v42q0 19-24 19H91v18',ruby,21)+line('M63 75h48q15 0 11 10 0 6-17 6H76q-13 0-13 9t17 9h40',pink,10)+repeat(5,i=>dot(53+i*18,49,12,ruby)),
    brain:path('M86 41C70 14 41 30 42 50c-24 2-29 33-16 43-14 17 2 35 16 35q13 35 44 10ZM94 41c16-27 45-11 44 9 24 2 29 33 16 43 14 17-2 35-16 35q-13 35-44 10Z',pink)+line('M44 52q17 2 17 19m11 51q-13-25 0-37m-44 7q0-12 14-13m-2 47q0-17 14-22M138 50q-18 2-19 20m-12 49q11-22 0-35m44 10q-2-14-15-15m2 44q1-14-14-16','#cc5d69',5),
    bone:turn(41,box(75,34,30,103,7,milk)+repeat(2,i=>dot(76+28*i,38,18,milk)+dot(76+28*i,136,18,milk))+line('M84 64v47','#fcfff4',5)),
    joint:turn(25,box(75,18,30,63,10,milk)+box(66,59,48,23,11,milk)+box(75,100,30,60,8,milk)+box(67,95,46,21,10,milk)+box(68,84,44,9,4,honey))+line('M137 66l11-8m-4 29h14m-20 19 10 9',honey,5),
    scale:box(27,36,126,120,22,mint)+box(26,29,126,120,22,milk)+path('M52 56q39-23 75 0l-11 29H63Z',ink)+line('M90 80l15-23',honey,5)+dot(90,80,6,ruby)+oval(60,114,14,23,mint)+oval(118,114,14,23,mint),
    tape:oval(72,108,52,28,wood)+box(20,74,104,36,3,honey)+oval(72,74,52,26,honey)+repeat(4,i=>oval(72,74,44-i*9,21-i*4,i===3?ink:i%2?'#fad068':'#da9c36'))+path('M70 101q61 1 86-21v34q-30 22-86 22Z',honey)+repeat(9,i=>line('M'+(80+i*9)+' '+(104-i*i*.28)+'v'+(i%2?8:14),'#885224',2)),
    capsule:turn(36,box(44,29,42,110,22,milk)+path('M44 84V51q0-23 21-23t21 23v33Z',ruby)+line('M54 54v19',cream,4))+turn(-18,oval(125,122,28,15,milk)+oval(125,114,28,15,cream)+line('M112 101l25 25','#cec9ac',3),125,122),
    vitamins:bottle+box(68,20,44,27,5,mint)+box(54,72,72,56,3,honey)+dot(90,100,21,cream)+sprigs(90,114,.55)+turn(-30,box(114,125,42,21,10,ruby),134,135),
    checkup:clipboard+repeat(3,i=>line('M56 '+(63+i*28)+'l5 5 9-12',ink,3)+dash(81,63+i*28)),
    hospital:box(17,81,145,68,4,sky)+box(51,32,78,118,5,milk)+group('translate(30 4) scale(.67)',cross(ruby))+box(75,111,30,39,4,ink)+repeat(6,i=>box(27+i%2*110,92+Math.floor(i/2)*18,13,11,2,cream)),
    stethoscope:line('M40 34H28V67q0 39 36 39t36-39V34H88',milk,9)+line('M64 107v10q0 29 32 29t32-33V92',mint,8)+dot(128,79,24,milk)+dot(128,79,17,sky)+dot(128,79,9,ink)+dot(41,34,7,honey)+dot(87,34,7,honey),
    microscope:line('M65 54q70-12 66 37-4 39-60 39',sky,15)+turn(20,box(57,27,29,71,5,milk)+box(52,20,39,13,3,mint)+box(62,98,20,10,3,sky),70,48)+dot(90,65,14,honey)+box(30,118,85,10,4,milk)+box(43,137,100,15,6,mint),
    dna:turn(27,line('M54 19c0 65 72 66 72 139',sky,10)+line('M126 19C126 84 54 85 54 158',milk,10)+repeat(9,i=>line('M'+(90-Math.abs(29*Math.cos(i*Math.PI/8)))+' '+(25+i*16)+'h'+Math.abs(58*Math.cos(i*Math.PI/8)),i%2?honey:ruby,5))),
    ribbon:path('M33 136Q160 27 90 27T146 137l-28 9Q36 78 62 35q28-36 56 0 23 40-59 111Z',pink)+path('M74 105l19-20 12 16-16 19Z','#d85072'),
    protection:shield+cross(cream),
    skin:bottle+box(77,20,25,18,3,sky)+box(73,15,51,10,5,cream)+box(54,77,72,49,3,mint)+path('M90 83q-28 36 0 36t0-36',milk),
    handwash:path('M52 122 23 85q-5-17 11-10l17 17V52q5-15 13-1l3 29V35q6-17 14-1l2 42V30q8-16 14 0l2 46V44q11-14 15 0l1 57q-3 45-42 40Z',milk)+bob(dot(116,124,25,sky)+dot(146,98,12,sky)+dot(143,137,8,milk)+shine(101,122)),
    mask:path('M43 61Q5 35 25 94t30 17m84-50q36-26 16 33t-30 17',milk)+path('M34 58q55-29 112 0v56q-55 51-112 0Z',sky)+line('M51 68q39-15 77 0M51 86q39 13 77 0M51 103q39 15 77 0',cream,3),
    temperature:turn(30,box(75,14,30,127,15,milk)+dot(90,132,23,milk)+dot(90,132,16,ruby)+box(84,52,12,80,6,ruby)+repeat(5,i=>line('M111 '+(29+i*14)+'h'+(i%2?8:15),cream,4))),
    weather:path('M37 95Q5 95 24 63q7-10 21-7 19-58 62-23 42-9 40 27 35 30-6 35Z',milk)+bob(repeat(3,i=>path('M'+(57+i*34)+' '+(104+i%2*15)+'q-24 31 0 31t0-31',sky))),
    breath:line('M26 69h80q26-2 18-23t-29-7M50 89h86q29 0 22-22M23 109h64q26 4 20 21t-24 9',cream,7)+bob(twig(35,140,76,.62)),
    chat:box(18,32,118,72,27,milk)+path('M40 89v38l40-34Z',milk)+repeat(3,i=>dot(48+i*26,61,6,mint))+box(78,85,84,54,20,mint)+path('M147 122v34l-31-25Z',mint)+group('translate(83 82) scale(.38)',heart),
    mood:bob(dot(90,87,62,honey)+dot(68,80,5,ink)+dot(112,80,5,ink)+line('M67 103q22 29 46 0',ink,6)+oval(49,95,9,5,pink)+oval(131,95,9,5,pink)),
    book:path('M18 44Q53 33 90 56q34-23 72-12v94q-38-8-72 9-34-17-72-9Z',honey)+path('M24 34q36-5 66 16 31-21 66-16v94q-39-5-66 14-30-19-66-14Z',milk)+line('M90 50v91','#c7b997',3)+repeat(4,i=>line('M38 '+(56+15*i)+'l37 8m31 0 37-8','#91a284',4))+path('M116 37v40l10-7 9 4V32Z',ruby),
    idea:bob(path('M70 118C70 93 29 84 48 44c18-36 67-37 84 1 19 41-22 46-22 73Z',honey)+line('M86 115 72 68l18 12 20-12-14 47',cream,5)+box(68,114,44,27,7,milk)+box(78,139,24,10,6,sky)+line('M68 128h43','#adbca7',3)+line('M18 56h12m120 0h12M33 19l9 9m96 0 9-9',honey,4)),
    search:turn(-2,handle+dot(80,76,54,milk)+dot(80,76,46,sky)+line('M51 65q7-18 24-19',cream,6)+sprigs(79,102,.94)),
    habit:clipboard+tick+line('M66 120h49','#87a892',5)+bob(twig(122,137,26,1.05)),
  };

  // Use only the prompt, never the correct answer or explanation. Where the
  // subject could be a solution, step back to a neutral scene for that topic.
  const rules = [
    ['search','건강 상식',/광고|홍보 문구|제품의 효능|기사를 읽|정보를 찾/],
    ['tea','커피와 음료',/홍차|녹차|루이보스|허브차|보리차|우롱차|티백|카페인이 없는 차|찻잎|차를 (?:마|고|우)|찻물/],
    ['coffee','커피와 음료',/커피|아메리카노|에스프레소|카페라떼|라테|디카페인|콜드브루|커피콩|원두/],
    ['pressure','혈압 관리',/혈압|가정혈압|커프/],
    ['glucose','혈당 관리',/혈당|당뇨|당화혈|인슐린|포도당 부하/],
    ['artery','혈관 건강',/혈관|동맥|정맥혈|콜레스테롤|혈전|뇌졸중|지질|중성지방|혈류|LDL|HDL|혈행|뇌경색/i],
    ['heart','심장 건강',/심장|심박|심근|맥박|부정맥|심방|심부전|협심증|심혈관/],
    ['drop','혈액과 건강',/빈혈|혈액|혈색소|적혈구|백혈구|철분|헤모글로빈|헌혈|혈소판/],
    ['eye','눈 건강',/선글라스|라식|노안|마이봄샘|눈앞|안구|눈물|각막|안경|콘택트|렌즈|눈[이을에곱꺼시병부가]|시력|눈 건|백내장|녹내장|황반|근시|깜빡임/],
    ['headset','소리와 청력',/이어폰|헤드폰|볼륨|청취/],
    ['ear','귀 건강',/청력|귓|이명|이석증|청각|큰 소리|데시벨|귀 건강|노이즈캔슬링|달팽이관|소음|(?:^|[ ·])귀[가를에지의]|고막|중이염|난청|청각/],
    ['brush','구강 관리',/양치|칫솔|치실|치약|가글|치간/],
    ['tooth','구강 건강',/치과|치주|잇몸|치아|구강|충치|치석|법랑질|입냄새|치태|이갈이|혓바닥/],
    ['skin','피부와 모발',/피부|두피|보습|머리카락|여드름|세안|로션|샴푸|탈모|각질|샤워(?! 커튼)|비듬|드라이어|면도|화장품|모발|젖은 머리|손톱|머리를 말|블랙헤드|자외선 차단제/],
    ['sun','햇빛과 생활',/햇볕|햇빛|자외선|일광|일조|아침 빛|흐린 날|바깥 빛|일출|선크림/],
    ['phone','디지털 생활',/스마트폰|핸드폰|휴대폰|휴대전화|블루라이트|알림을/],
    ['screen','눈과 화면',/화면|모니터|컴퓨터|노트북|키보드|마우스|태블릿/],
    ['pillow','잠과 휴식',/베개|침대|침구|침실|이불|매트리스|침상/],
    ['clock','하루 리듬',/알람|생체 리듬|생체시계|밤낮|일주기|시차|일주 리듬|교대 근무|기상 시간|기상 시각|수면 리듬|수면 시간|수면시간|자고 일어/],
    ['moon','잠과 휴식',/수면|취침|숙면|불면|(?:^| )자는 |깊은 잠|잔 시간|잠[을이도들에과잘자꼬]|잠드|잠든|잠자는|잤|자고 나|자기 전|낮잠|밤잠|코골|졸림|졸음|졸리|잠자|밤에 깨|야근|야간 근무/],
    ['bicycle','자전거와 운동',/자전거|사이클|페달/],
    ['swimming','물속 운동',/수영|물속 걷|아쿠아|물속에서/],
    ['stretch','유연성과 자세',/스트레칭|요가|유연성|폼롤러|필라테스|가동 범위|몸을 풀/],
    ['shoe','걷기와 운동',/걷|걸음|걸을|걸었|걸어|걸으|보폭|산책|달리[기면]|달릴|러닝|달려|조깅|마라톤|등산|계단|트레드밀|운동화|신발|만 보|[0-9]보/],
    ['joint','관절과 자세',/관절|무릎|척추|어깨|근막|통풍 |요통|디스크|허리 통증|발뒤꿈치|손가락 관절|허벅지|종아리|발바닥|허리[에를가]|발가락|하이힐|책상|의자에|자세로|턱관절|발목|팔꿈치|손목|목이 뻐근/],
    ['bone','뼈 건강',/골밀도|골절|골다공증|뼈|골격/],
    ['dumbbell','근육과 운동',/아령|덤벨|벤치프레스|스쿼트|근력|웨이트|근육|데드리프트|악력|저항운동|저항 운동|플랭크|헬스장|바벨|근감소|중량/],
    ['tape','몸의 변화',/허리둘레|복부비만|내장지방|뱃살|체질량|BMI|체성분|체지방|복부 지방/i],
    ['scale','체중 관리',/체중|과체중|몸무게|다이어트|감량|살을 빼|살이 찌|비만|요요현상|체지방/],
    ['timer','운동과 활동',/운동|전력질주|HIIT|하이킹|클라이밍|골프|트레이닝|유산소|훈련|심폐|활동량|신체 활동|신체활동|워밍업|오래 앉|오래 서 |균형 감각|낙상/],
    ['gut','장 건강',/장내|장 건강|대장|소장|유산균|프로바이오|프리바이오|대변|배변|변비|설사|과민성|방귀|장이 |장에 |마이크로바이옴|장운동|장 운동/],
    ['stomach','소화 건강',/위장|위염|역류|위산|속쓰|속이 쓰|소화|복통|식도|십이지장|복부 팽만|더부룩|담낭|담석|(?:^| )위(?:에서|가|의) |장염/],
    ['brain','뇌와 기억',/기억|인지 |인지기능|치매|알츠하이머|두뇌|뇌[의에가를파신]|신경계|신경 전달|두통|집중력/],
    ['lungs','호흡기 건강',/폐 |폐가|폐의|폐렴|폐활량|산소포화도|기관지|천식|기침|객담|가래|담배|금연|흡연|니코틴(?!산)|폐암/],
    ['breath','호흡과 휴식',/호흡|숨을|숨이|숨쉬|명상|숨 고/],
    ['handwash','생활 위생',/표백제|소독제|청소|손씻|손 씻|손을 씻|손 소독|손소독|손 위생|비누|손을 닦/],
    ['mask','생활과 환경',/재채기|코막힘|콧물|마스크|미세먼지|청정기|필터|HEPA|비염|라돈|실내 냄새|실내에 사람|황사|환기|대기 오염|바이러스|독감|감기 |감염|코로나/],
    ['weather','날씨와 생활',/습도|결로|보온|찬바람|추운 날|제습|가습|겨울|여름|난방|냉방|에어컨|실내 공기|더운 날|장마/],
    ['temperature','체온과 환경',/체온|열사병|온열질환|폭염|발열|기온|추위|더위|땀을|땀이|체열/],
    ['chat','함께하는 건강',/대화|가족과|가족이|사회적|친구|주변 사람|외로|외롭|지지|격려|이야기하/],
    ['mood','마음 건강',/심리|불안|감정|기분|스트레스|행복|명상|긴장|화가 |분노|마음|우울|자책/],
    ['dna','유전과 건강',/유전|가족력|DNA|염색체|돌연변이/i],
    ['ribbon','암과 건강',/암[은을이의과에으로도]|암 (?:예방|위험|검|환|치|발|수술|재발|진단)|항암|발암|종양|방사선 치|전이성|암종|암세포|암$|췌장암|[폐위간대유방]암/],
    ['hospital','진료와 건강',/응급|119|수술|재활|증상|진료|병원|의료진|의사에게|입원|치료 중|갑자기 심/],
    ['checkup','건강과 검진',/건강검진|검진|중복 검사|조영제|CT|MRI|MRA|선별검사|내시경|조직검사|영상검사|초음파|검사 [결전후]|검사에서|검사로/],
    ['vitamins','영양과 건강',/비타민|영양제|보충제|건강기능식품|건기식|종합영양|영양 보충|미네랄|아연|마그네슘|셀레늄|오메가|엽산|칼슘/],
    ['capsule','약과 건강',/약[물국을과의효사제]|복용|복약|처방|진통제|항생제|해열제|항응고제|약 먹|약 보관|약을|스테로이드|약이/],
    ['microscope','건강 과학',/세포|효소|대사|연구|근거|상관관계|인과관계|임상|실험|논문|호르몬|통계|연관성|염증|미생물|단백질이란/],
    ['protection','건강과 예방',/백신|예방접종|접종|면역|알레르기|예방하는|예방을/],
    ['stethoscope','우리 몸',/산소치료|중입자 치료|출산|파킨슨|요로결석|상처|췌장|콩팥|신장 |신장이|신장병|간장 질환|간경|지방간|간염|간 기능|갑상선|배뇨|소변|방광|월경|생리통|갱년기|임신|폐경|유방|신경|질환|질병|장기인|건강 상태/],
    ['fridge','식품 보관',/냉장|냉동|보관|해동|실온|상온|보존|남은 음식|저장|식중독/],
    ['microwave','주방과 조리',/전자레인지|오븐|에어프라이어|다시 데|데울/],
    ['cooking','조리와 식사',/조리|요리|가열|프라이팬|굽|구울|볶|튀김|찌기|데치|냄비|끓|삶을|도마|익히|익힘|고구마|카레|찌개|국물|수프/],
    ['label','식품 정보',/영양[성정표]|영양 표시|영양표|표시|라벨|원재료|유통기한|소비기한|성분표|1회 제공|무첨가|제품의|함량/],
    ['water','수분 섭취',/물을|마신 물|수분|생수|탄산수|물은|물만|물 마|탈수|미지근한 물|물 섭취|갈증/],
    ['milk','우유와 유제품',/유제품|우유|유당|두유|요거트|치즈|요구르트|유청/],
    ['juice','음료와 생활',/음료|카페인|(?:^| )술[을이과에]|알코올|주스|토닉워터|코코아|코코넛워터|과즙|맥주|음주|숙취|술자리|소주|와인|과음|마시는/],
    ['apple','과일과 식사',/사과/],
    ['fruit','과일과 식사',/과일|과일류|바나나|레몬|파인애플|베리|딸기|오렌지|과육|자몽|포도(?!당)|수박|키위|건과|감귤|망고|아보카도|복숭아|체리|귤을/],
    ['beans','콩과 식사',/두부|대두|콩물|렌틸|서리태|완두|(?:^|[^땅])콩(?!팥)|된장|청국장/],
    ['nuts','견과와 씨앗',/견과|호두|아몬드|캐슈|피스타치오|땅콩|씨앗|참깨|들깨|검은깨|헤이즐넛|아마씨|잣을/],
    ['eggs','달걀과 식사',/달걀|계란|노른자|흰자/],
    ['fish','수산물과 식사',/생선|고등어|참치|연어|조개|수산물|해산물|해물|해조류|미역|다시마|오징어|새우|어패류|굴을/],
    ['meat','육류와 식사',/고기|육류|가공육|돼지|삼겹살|닭|소시지|붉은 육|소고기|쇠고기|육회|베이컨/],
    ['herbs','식물과 식사',/허브|향신료|새싹|민트|강황|후추|생강|마늘|식물성 식품|잎채소/],
    ['greens','채소와 식사',/채소|야채|양배추|브로콜리|당근|시금치|고구마|오크라|토란대|토마토|감자|버섯|파프리카|양파|샐러드|오이|깻잎|호박|나물|무를|상추|배추|파를|고추/],
    ['bread','빵과 간식',/빵|샌드위치|케이크|과자|도넛|토스트|쿠키|비스킷|초콜릿|아이스크림|강력분|베이킹|밀가루/],
    ['grain','곡물과 식사',/퀴노아|통밀|통곡|시리얼|잡곡|곡물|귀리|보리|곡류|오트밀|옥수수|밀을|현미/],
    ['rice','밥과 식사',/밥|쌀|끼니|아침 식사|반찬|아침을|도시락/],
    ['oil','지방과 식사',/기름|올리브|식용유|지방|산패|버터|불포화|포화지방|오일/],
    ['salt','식사와 간',/소금|나트륨|염분|짠 |간장|저염|싱겁|짜게/],
    ['sugar','당과 식사',/설탕|당류|감미료|당분|단맛|당알코올|시럽|단 음식|꿀을|첨가당|당을/],
    ['basket','음식과 영양',/음식|식품|식사|먹|식이|영양|식재료|식감|먹거리|가루|전분|영양소|주재료|주원료|감칠맛|섬유질|프로틴|아미노산|맛살|BCAA|말린 감|간편식|건강식|단백질|칼로리|탄수화물|식단|급식|열량|비건|채식|점심|저녁|아침|간식|야식|장보|가공|포만감|섭취|배고|발효|식욕|과식|절식|배가 고|단식|식후|한 끼|소스|과당|반죽|요식|면을/],
    ['habit','건강 습관',/습관|목표|실천|계획|루틴|기록|규칙|작심|꾸준|동기|생활|관리|행동/]
  ];
  const neutral=['book','idea','search'];
  const palettes={
    dusk:'moon pillow clock brain eye ear phone screen headset mood',
    blue:'water swimming weather mask handwash breath lungs pressure glucose tooth brush fridge',
    spice:'tea coffee grain sugar eggs oil bread nuts cooking meat fruit temperature',
  };
  const shades={};
  for(const [k,ids] of Object.entries(palettes)) for(const id of ids.split(' ')) shades[id]=k;
  // If just one option names the object in the drawing, avoid hinting at
  // that option. Treat all four options alike, irrespective of correctness.
  const pictured = {
    apple:/사과/, tea:/찻잔|홍차|녹차|허브차/, coffee:/커피/, juice:/주스|레몬|오렌지/,
    water:/^물(을| |$)|생수/, eggs:/달걀|계란/, grain:/쌀|통밀|밀알/, beans:/콩(?!팥)/,
    milk:/우유/, bread:/빵/, greens:/토마토|샐러드/, rice:/쌀|밥/, oil:/기름/,
    fruit:/과일|사과|포도|귤|오렌지/, fish:/생선/, nuts:/견과류|아몬드/, bicycle:/자전거/,
    dumbbell:/아령|덤벨/, scale:/체중/, heart:/심장/, lungs:/폐(?!경)/, bone:/뼈/, eye:/눈|안구/,
    ear:/귀/, brain:/뇌/, tooth:/이빨|치아/, stomach:/위장|^위$/, salt:/소금/, sugar:/설탕/,
    capsule:/알약/, tape:/줄자/, screen:/컴퓨터/, stethoscope:/청진기/, clock:/시계/, hospital:/병원/,
    brush:/칫솔/, temperature:/체온계/, gut:/대장|소장/, phone:/휴대폰|스마트폰/, sun:/햇빛|태양/,
    basket:/사과|당근|빵/, vitamins:/보충제|영양제/, shoe:/운동화/, herbs:/허브|새싹/,
    label:/표시|라벨|성분표/, fridge:/냉장고/, mask:/마스크/, swimming:/수영/, microwave:/전자레인지/,
    protection:/예방접종/, pressure:/혈압계/, glucose:/혈당계/, dna:/DNA|유전자/, skin:/보습제/,
    weather:/비가|빗물/, microscope:/현미경/, headset:/헤드폰|이어폰/, meat:/고기/,
    checkup:/검사|기록/, handwash:/손 씻기/, pillow:/베개/, moon:/밤에|달빛/, timer:/초시계/
  };
  function pick(q){
    const source=q.question.trim();
    const found=rules.find(([, ,pattern])=>pattern.test(source));
    if (found) {
      const [id,topic]=found;
      const object=pictured[id];
      if (!object || object.test(source) ||
          [q.correct,...q.wrong].filter(choice=>object.test(choice)).length !== 1) {
        return {id,topic,shade:shades[id]||'jade'};
      }
    }
    const seed=Array.from(source).reduce((n,c)=>n+c.charCodeAt(0),0);
    return {id:neutral[seed%neutral.length],topic:'건강 상식',shade:'jade'};
  }
  function draw(q,hero){
    const {id,topic,shade}=pick(q);
    hero.dataset.shade=shade;
    hero.dataset.picture=id;
    hero.querySelector('#nb-topic').textContent=topic;
    hero.querySelector('.nb-drawing').innerHTML=scenes[id];
  }
  window.QuizArt={pick,draw};
})();
