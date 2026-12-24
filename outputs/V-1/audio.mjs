// פס קול מקורי, מחושב כולו מנוסחאות: ים, מצע, תיבת נגינה ואפקטים. node audio.mjs out.wav
import fs from 'node:fs';
const R=44100,D=46,N=R*D,L=new Float32Array(N),Q=new Float32Array(N),T=Math.PI*2;
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647*2-1;
const add=(i,v,p=0)=>{if(i>=0&&i<N){L[i]+=v*(1-p*.5);Q[i]+=v*(1+p*.5)}};
const hz=m=>440*2**((m-69)/12);
// ים: רעש מסונן שנושם, נעלם בחלל
let env=1,a=0,b=0,a2=0,b2=0;for(let i=0;i<N;i++){const t=i/R,sea=t<1.3?1:t<3?.35:t<6.8?.06:t<17?.6:t<26.8?1.1:t<40.8?.05:.9+.4*sm(43,44.5,t),w=.45+.55*Math.sin(T*t/5.2)**2;
 const k=.025+.05*w;a+=k*(rand()-a);b+=k*(a-b);a2+=k*(rand()-a2);b2+=k*(a2-b2);env+=(sea-env)*.00012;L[i]+=b*env*w*1.15;Q[i]+=b2*env*w*1.15}
// מצע אקורדים
const CH=[[0,1.3,[50,57,62,66,69],1],[1.3,7,[38,50,57],.55],[7,13,[47,54,62,66],.8],[13,17,[43,50,59,62],.8],[17,23,[40,52,59,67],.8],[23,27,[45,52,61,64],.9],[27,32,[38,50,57,62],.8],[32,38,[47,54,59,66],.8],[38,41,[43,50,57,62],.75],[41,43,[45,52,59],.7],[43,46,[38,50,57,62,66,69],1.15]];
for(const[s,e,ns,g]of CH)ns.forEach((n,j)=>{const f=hz(n),rel=e===1.3?.03:.7,at=s===0?.02:.5;for(let i=Math.floor(s*R);i<Math.min(N,(e+rel)*R);i++){const t=i/R,v=sm(s,s+at,t)*(1-sm(e,e+rel,t));const x=Math.sin(T*f*t)+.5*Math.sin(T*f*1.003*t+j)+.18*Math.sin(T*f*2*t);add(i,x*v*g*.026,(j%2?1:-1)*.5)}});
// צליל תיבת נגינה
const bell=(t0,m,g=.11,d=1.1,p=0)=>{const f=hz(m);for(let i=0;i<d*2.5*R;i++){const t=i/R;add(Math.floor(t0*R)+i,(Math.sin(T*f*t)*Math.exp(-t/d*3)+.35*Math.sin(T*f*3.01*t)*Math.exp(-t/d*9)+.12*Math.sin(T*f*5.4*t)*Math.exp(-t/d*18))*g*Math.min(1,t*400),p)}};
const mel=(s,step,ns,g=.085)=>ns.forEach((n,i)=>n&&bell(s+i*step,n,g,1.1,i%2?.6:-.6));
mel(0,.325,[74,78,81,86],.1);
mel(9.2,.5,[78,0,74,81,0,78,86],.085);mel(13,.333,[74,79,83,86,83,79,74,79,83,86,83,79],.07);mel(17.2,.5,[76,79,83,0,74,71,67,64],.08);mel(23.2,.4,[73,76,81,85,0,81,76,73,76],.085);
mel(27.2,.5,[74,0,78,0,81,0,78,0],.08);mel(32.4,.36,[78,74,71,74,79,76,73,76,81,78,74,71,69,71,74],.07);mel(38.2,.45,[74,79,81,86,81,79],.075);mel(43.05,.24,[74,78,81,86,90,93],.1);mel(44.7,.4,[86,81,78],.08);
// אפקטים
const thump=(t0,f0,g,d=.5)=>{let ph=0;for(let i=0;i<d*3*R;i++){const t=i/R;ph+=T*(f0*(1+1.6*Math.exp(-t*22)))/R;add(Math.floor(t0*R)+i,Math.sin(ph)*Math.exp(-t/d*4)*g)}};
const hiss=(t0,d,g,k0,k1)=>{let x=0,y=0;for(let i=0;i<d*R;i++){const u=i/(d*R),k=k0+(k1-k0)*u;x+=k*(rand()-x);y+=k*(x-y);add(Math.floor(t0*R)+i,(x-y*.6)*Math.sin(Math.PI*u)**1.5*g)}};
thump(1.3,62,.5,.9);hiss(4,1.28,.22,.05,.5);bell(5.28,74,.14,1.4);bell(5.28,81,.08,1.4);
for(const t of[6.72,16.72,26.72,37.72,40.72])hiss(t,.55,.5,.12,.3);
thump(8.6,320,.12,.06);thump(8.8,380,.14,.06);bell(8.85,69,.09,.8);
hiss(17.45,.8,.35,.15,.45);thump(19.05,62,.4,.8);thump(31.2,190,.35,.25);bell(31.2,62,.1,.7);hiss(31.2,.35,.35,.5,.2);
hiss(35,1.6,.16,.05,.15);thump(43.02,73,.3,.8);
// הד קצר, נירמול, WAV
for(const[d,g]of[[.137,.22],[.211,.17],[.317,.12]]){const o=Math.floor(d*R);for(let i=N-1;i>=o;i--){const l=L[i-o];L[i]+=Q[i-o]*g;Q[i]+=l*g}}
let pk=0;for(let i=0;i<N;i++){L[i]=Math.tanh(L[i]*1.25);Q[i]=Math.tanh(Q[i]*1.25);pk=Math.max(pk,Math.abs(L[i]),Math.abs(Q[i]))}
const B=Buffer.alloc(44+N*4);B.write('RIFF');B.writeUInt32LE(36+N*4,4);B.write('WAVEfmt ',8);B.writeUInt32LE(16,16);B.writeUInt16LE(1,20);B.writeUInt16LE(2,22);B.writeUInt32LE(R,24);B.writeUInt32LE(R*4,28);B.writeUInt16LE(4,32);B.writeUInt16LE(16,34);B.write('data',36);B.writeUInt32LE(N*4,40);
for(let i=0;i<N;i++){const f=i<220?i/220:i>N-1300?(N-i)/1300:1;B.writeInt16LE(Math.round(L[i]/pk*.86*f*32767),44+i*4);B.writeInt16LE(Math.round(Q[i]/pk*.86*f*32767),46+i*4)}
fs.writeFileSync(process.argv[2],B);
