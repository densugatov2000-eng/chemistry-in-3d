// Conventional qualitative lobes, not a density calculation. Cartesian axes: x,y,z.
const norm=v=>{const n=Math.hypot(...v);return v.map(x=>x/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const pair=(v,phase=1)=>[{axis:norm(v),phase},{axis:norm(v.map(x=>-x)),phase}];
const deepFreeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(deepFreeze);Object.freeze(x);}return x;};
export const MODELS=deepFreeze({s:[],px:[{axis:[1,0,0],phase:1},{axis:[-1,0,0],phase:-1}],py:[{axis:[0,1,0],phase:1},{axis:[0,-1,0],phase:-1}],pz:[{axis:[0,0,1],phase:1},{axis:[0,0,-1],phase:-1}],dxy:[...pair([1,1,0]),...pair([1,-1,0],-1)],dxz:[...pair([1,0,1]),...pair([1,0,-1],-1)],dyz:[...pair([0,1,1]),...pair([0,1,-1],-1)],'dx2-y2':[...pair([1,0,0]),...pair([0,1,0],-1)],dz2:pair([0,0,1])});
function surface(fn,M=24,N=32){const pos=[];const at=(i,j)=>fn(i/M,j/N);for(let i=0;i<M;i++)for(let j=0;j<N;j++){const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);pos.push(...a,...b,...c,...a,...c,...d);}return pos;}
export function geometry(id){if(!Object.hasOwn(MODELS,id))throw Error('Unknown orbital');if(id==='s')return [{kind:'sphere',phase:1,positions:surface((t,u)=>{const a=Math.PI*t,b=2*Math.PI*u;return [.87*Math.sin(a)*Math.cos(b),.87*Math.sin(a)*Math.sin(b),.87*Math.cos(a)];})}];
 const d=id.startsWith('d');const parts=MODELS[id].map(({axis,phase})=>{const u=norm(cross(Math.abs(axis[2])>.9?[0,1,0]:[0,0,1],axis)),v=cross(axis,u);return {kind:'lobe',axis:[...axis],phase,positions:surface((t,q)=>{const a=-2*Math.PI*q;const r=(d?.43:.55)*Math.pow(Math.max(0,Math.sin(Math.PI*t)),.7)*(0.65+0.65*t);const z=(d?1.38:1.55)*t;return axis.map((x,i)=>x*z+r*(u[i]*Math.cos(a)+v[i]*Math.sin(a)));})};});
 if(id==='dz2')parts.push({kind:'torus',phase:-1,positions:surface((t,u)=>{const a=2*Math.PI*t,b=2*Math.PI*u,r=.63+.20*Math.cos(b);return [r*Math.cos(a),r*Math.sin(a),.20*Math.sin(b)];})});return parts;}
