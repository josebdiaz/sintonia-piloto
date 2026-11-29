/* Sintonía · saludo del isotipo (29 nov 2026).
   Los dos contraformas de la S son brazos: se rozan palma con palma al cruzarse y dorso con dorso al volver.
   Un solo movimiento continuo; al final la S queda igual al glifo original (piloto/assets/glifo.svg).
   Uso: SintoniaSaludo.reproducir(svg, {retraso: 400}) sobre un SVG que tenga .s-au, .s-al y, opcionales, .s-cuerpo, .s-r1, .s-r2 y .s-sp line.
   Revisión cuadro a cuadro: /marca/logo-animado/ */
(function(){
  const GOLD='#ebc46a', RED='#ff2500', INK='#0e1116';
  // S body with both counters filled (original glifo path, counters bridged)
  const HULL='M 507.0 774.5 C 678.5 768.2 791.2 715.9 813.0 632.5 C 819.1 609.2 819.1 578.5 813.0 554.4 L 788.2 421.6 L 788.2 256.9 C 685.6 221.3 581.2 206.1 478.1 212.0 C 325.4 220.8 213.0 277.1 190.3 356.4 C 180.9 388.9 184.8 429.3 199.6 453.9 L 203.2 554.6 L 203.2 724.6 C 291.9 760.9 403.6 778.3 507.0 774.5 Z';
  // Upper counter (arm reaching from the right), taken from the glifo path, extended to the right
  const ARM_U=[[813,554.4],
    ['C',799.4,500.7,747.8,467.5,662.8,457.5],['C',644.5,455.4,630.9,454.3,608.1,453.2],
    ['C',604.7,453.1,581.4,452.9,549.9,452.8],['C',495.7,452.6,495.1,452.5,487.5,451.5],
    ['C',469.6,449.0,459.4,439.9,458.0,425.2],['C',456.7,411.7,464.6,399.4,479.4,391.8],
    ['C',534.5,363.7,689.3,377.4,788.2,421.6],['L',880,421.6],['L',880,554.4],['L',813,554.4]];
  // Lower counter (arm reaching from the left), extended to the left
  const ARM_L=[[199.6,453.9],
    ['C',227.4,500.2,287.4,523.0,395.0,528.1],['C',419.0,529.2,432.5,529.5,472.2,529.5],
    ['C',511.4,529.5,514.8,529.6,522.4,531.4],['C',536.2,534.7,543.5,542.9,543.9,555.8],
    ['C',545.0,588.1,506.9,604.2,429.4,604.2],['C',348.9,604.2,262.7,586.2,203.2,554.6],
    ['L',120,554.6],['L',120,453.9],['L',199.6,453.9]];

  function sample(def){
    let [x0,y0]=def[0]; const pts=[[x0,y0]];
    for(const s of def.slice(1)){
      if(s[0]==='C'){const[,x1,y1,x2,y2,x3,y3]=s;const N=28;
        for(let i=1;i<=N;i++){const t=i/N,m=1-t;
          pts.push([m*m*m*x0+3*m*m*t*x1+3*m*t*t*x2+t*t*t*x3, m*m*m*y0+3*m*m*t*y1+3*m*t*t*y2+t*t*t*y3]);}
        x0=x3;y0=y3;
      }else{const[,x1,y1]=s;const N=8;
        for(let i=1;i<=N;i++){const t=i/N;pts.push([x0+(x1-x0)*t,y0+(y1-y0)*t]);}
        x0=x1;y0=y1;}
    }
    return pts;
  }
  const PU=sample(ARM_U), PL=sample(ARM_L);

  // "En sintonía": both arms map onto one shared horizontal band
  const YC=492, H=34;
  function edgeY(edge,x){
    for(let i=0;i<edge.length-1;i++){const[a,ay]=edge[i],[b,by]=edge[i+1];
      if((x-a)*(x-b)<=0&&a!==b)return ay+(by-ay)*(x-a)/(b-a);}
    return null;
  }
  // tipIdx: index of the hand tip; topFirst: whether the samples before the tip are the top edge
  function lineTargets(pts,tipIdx,endIdx,topFirst){
    const A=pts.slice(0,tipIdx+1),B=pts.slice(tipIdx,endIdx+1);
    const TOP=topFirst?A:B,BOT=topFirst?B:A;
    return pts.map(([x,y],i)=>{
      if(i>endIdx)return null;
      const tp=edgeY(TOP,x),bt=edgeY(BOT,x);
      let f=.5; if(tp!=null&&bt!=null&&bt-tp>1)f=clamp((y-tp)/(bt-tp));
      else if(tp!=null&&bt==null)f=0; else if(bt!=null&&tp==null)f=1;
      return YC-H+2*H*f;
    });
  }

  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const sstep=v=>{v=clamp(v);return v*v*(3-2*v)};
  const eio=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
  const ein=x=>x*x*x;
  const eout=x=>1-Math.pow(1-x,3);
  const eback=x=>{const c1=1.5,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
  // Influence: 0 at the shoulder, 1 at the hand
  const WU=x=>sstep((780-x)/260), WL=x=>sstep((x-220)/250);
  // Merge weight: full line between the shoulders, original shape kept at the openings
  const MU=x=>sstep((790-x)/200), ML=x=>sstep((x-210)/200);
  const WW=x=>sstep((x-210)/190)*sstep((790-x)/190);
  // Upper arm: samples 0..140 run along its bottom edge to the tip, 140..196 along its top edge
  const TU=lineTargets(PU,140,196,false);
  // Lower arm: samples 0..112 run along its top edge to the tip, 112..168 along its bottom edge
  const TL=lineTargets(PL,112,168,true);

  // One continuous take: palm clap -> wave -> hands slide past each other -> back clap -> wave -> rest
  // Two glancing touches in one continuous take: palms brush on the way into the cross, backs brush on the way home
  const UA=-22, UX=160;            // pulled apart, fully crossed
  const T={a0:.25,a1:.62,x1:1.32,r1:2.1};
  const crossAt=(a,b,from,to,at)=>{let lo=0,hi=1;for(let i=0;i<30;i++){const md=(lo+hi)/2;const v=from+(to-from)*eio(md);if((to>from)?v<at:v>at)lo=md;else hi=md}return a+lo*(b-a)};
  T.h1=crossAt(T.a1,T.x1,UA,UX,41);    // palms meet at offset 41
  T.h2=crossAt(T.x1,T.r1,UX,0,106);    // backs meet at offset 106
  const HITS=[T.h1,T.h2];
  const seg=(t,a,b)=>clamp((t-a)/(b-a));
  const jolt=d=>11*Math.sin(2*Math.PI*d/.2)*Math.exp(-d/.09);
  function state(t){
    let uy=0,ux=0,m=0;const p=[];
    if(t<T.a0){}
    else if(t<T.a1){const k=eio(seg(t,T.a0,T.a1));uy=UA*k;ux=10*k}
    else if(t<T.x1){const k=eio(seg(t,T.a1,T.x1));uy=UA+(UX-UA)*k;ux=10*Math.max(0,1-2.5*k);
      if(t>T.h1)uy-=jolt(t-T.h1)}
    else if(t<T.r1){const k=eio(seg(t,T.x1,T.r1));uy=UX*(1-k);
      if(t>T.h2)uy+=jolt(t-T.h2)*(1-seg(t,T.r1-.15,T.r1))}
    if(t>=T.h1&&t<T.h1+.9)p.push([seg(t,T.h1,T.h1+.9),1,.45]);
    if(t>=T.h2&&t<T.h2+.9)p.push([seg(t,T.h2,T.h2+.9),-1,.45]);
    let a=-1;for(const h of HITS)if(t>=h)a=t-h;
    const big=false;
    return {uy,ux,m:clamp(m),p,a,big};
  }
  const A=26;
  // One clean sine period across the line, travelling left to right and slowing down; amplitude swells in and out
  function wave(x,ws){let s=0;if(!ws)return 0;
    for(const[u,dir,g]of ws)s+=g*A*Math.sin(Math.PI*u)*Math.sin(2*Math.PI*((x-220)/560-dir*eout(u)));
    return s}
  function armPath(pts,W,M,T,dy,dx,m,p){
    let d='';
    for(let i=0;i<pts.length;i++){const[x,y]=pts[i];const w=W(x);
      let yy=y+w*dy;
      if(m>0&&T[i]!=null){const wm=M(x)*m;yy+=(T[i]-yy)*wm}
      yy+=WW(x)*wave(x,p);
      d+=(i?'L':'M')+(x+w*dx).toFixed(1)+' '+yy.toFixed(1);}
    return d+'Z';
  }

  const C={x:505,y:491};
  const SPARK_ANG=[-100,-75,-50,80,105,130].map(d=>d*Math.PI/180);
  const DUR=3.1;
  const svgPath=def=>{let d='M '+def[0].join(' ');for(const s of def.slice(1))d+=' '+s.join(' ');return d+' Z'};

  function cuadro(t){
    const s=state(t);
    const dU=armPath(PU,WU,MU,TU,s.uy,s.ux,s.m,s.p), dL=armPath(PL,WL,ML,TL,-s.uy,-s.ux,s.m,s.p);
    const a=s.a;
    let sc=1; if(a>=0&&a<.34){const f=a/.34;sc=1+(s.big?.032:.012)*Math.sin(Math.PI*f)*(1-.5*f)}
    const rip=(age)=>{if(age<0||age>.95)return null;const e=eout(age/.95);return{r:99+(s.big?40:22)*e,w:(s.big?2.6:1.2)*(1-e)+.4,o:(s.big?.8:.4)*(1-e)}};
    const R1=rip(a),R2=s.big?rip(a-.16):null;
    let sp=null; if(a>=0&&a<.42){const f=a/.42,e=eout(f),r0=135+75*e,len=(s.big?46:24)*(1-f)+6,o=(s.big?1:.6)*(1-f*f);
      sp=SPARK_ANG.map(th=>({x1:C.x+Math.cos(th)*r0,y1:C.y+Math.sin(th)*r0,x2:C.x+Math.cos(th)*(r0+len),y2:C.y+Math.sin(th)*(r0+len),o}))}
    return {dU,dL,sc,R1,R2,sp};
  }
  function refs(svg){return {au:svg.querySelector('.s-au'),al:svg.querySelector('.s-al'),cuerpo:svg.querySelector('.s-cuerpo'),
    r1:svg.querySelector('.s-r1'),r2:svg.querySelector('.s-r2'),sp:[...svg.querySelectorAll('.s-sp line')]}}
  function pintar(R,f){
    R.au.setAttribute('d',f.dU);R.al.setAttribute('d',f.dL);
    if(R.cuerpo)R.cuerpo.setAttribute('transform','translate(100 100) scale('+f.sc.toFixed(4)+') translate(-100 -100)');
    for(const[el,c]of[[R.r1,f.R1],[R.r2,f.R2]]){if(!el)continue;
      if(c){el.setAttribute('r',c.r.toFixed(2));el.setAttribute('stroke-width',c.w.toFixed(2));el.setAttribute('opacity',c.o.toFixed(3))}
      else el.setAttribute('opacity','0')}
    R.sp.forEach((ln,i)=>{const c=f.sp&&f.sp[i];if(!c){ln.setAttribute('opacity','0');return}
      for(const k of['x1','y1','x2','y2'])ln.setAttribute(k,c[k].toFixed(1));ln.setAttribute('opacity',c.o.toFixed(3))});
  }
  function reposo(R){R.au.setAttribute('d',svgPath(ARM_U));R.al.setAttribute('d',svgPath(ARM_L));
    if(R.cuerpo)R.cuerpo.removeAttribute('transform');
    [R.r1,R.r2,...R.sp].forEach(el=>el&&el.setAttribute('opacity','0'))}
  // Plays once; resolves at rest. Respects reduced motion (stays still).
  function reproducir(svg,op){op=op||{};const R=refs(svg);
    return new Promise(res=>{
      if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){reposo(R);res();return}
      let t0=null;
      const paso=now=>{if(t0==null)t0=now;const t=(now-t0)/1000;
        if(t>=DUR){reposo(R);res();return}
        pintar(R,cuadro(t));requestAnimationFrame(paso)};
      setTimeout(()=>requestAnimationFrame(paso),op.retraso||0);
    });
  }
  window.SintoniaSaludo={DUR,T,HULL,ARM_U:svgPath(ARM_U),ARM_L:svgPath(ARM_L),SPARKS:SPARK_ANG.length,cuadro,refs,pintar,reposo,reproducir,colores:{GOLD,RED,INK}};
})();
