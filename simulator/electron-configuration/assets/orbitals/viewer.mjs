import * as T from '../vendor/three-local.mjs';
import {geometry,MODELS} from './geometry.mjs';
import {LABELS} from '../ui/research.mjs';
const HOME=[3.6,4.2,2.4];
export function createViewer(host,onFailure,adapters={}){
 const requestFrame=adapters.requestFrame??(f=>requestAnimationFrame(f)),cancelFrame=adapters.cancelFrame??(i=>cancelAnimationFrame(i));
 let renderer,controls,observer,scene,camera,root,axes,canvas,raf=0,dead=false,ready=false,current=null;const events=new AbortController();const {signal}=events;
 const labels=Object.fromEntries(['x','y','z'].map(k=>{const el=document.createElement('span');el.className='axis-label axis-'+k;el.textContent=k;return [k,el]}));
 function release(obj){obj?.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
 function render(){raf=0;if(dead)return;try{camera.updateMatrixWorld();renderer.render(scene,camera);for(const [i,k] of ['x','y','z'].entries()){const v=[0,0,0];v[i]=1.82;const p=new T.Vector3(...v).project(camera);labels[k].style.left=(p.x+1)*50+'%';labels[k].style.top=(1-p.y)*50+'%';labels[k].hidden=!axes.visible;}}catch(e){fail();}}
 function schedule(){if(!dead&&!raf)raf=requestFrame(render)}
 function resize(){if(dead)return;try{const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();schedule();}catch(e){if(!ready)throw e;fail();}}
 function reset(){if(dead)return;camera.position.set(...HOME);controls.target.set(0,0,0);camera.zoom=1;camera.updateProjectionMatrix();controls.update();schedule();}
 function dispose(){if(dead)return;dead=true;events.abort();observer?.disconnect();if(raf)cancelFrame(raf);controls?.dispose();release(root);release(axes);renderer?.dispose();renderer?.forceContextLoss();canvas?.remove();Object.values(labels).forEach(el=>el.remove());}
 function fail(){if(dead)return;dispose();onFailure();}
 function mesh(part){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(part.positions,3));g.computeVertexNormals();return new T.Mesh(g,new T.MeshStandardMaterial({color:part.phase===1?0x49cde4:0xf4af76,roughness:.48,metalness:.04,side:2}));}
 function select(id){if(dead||current===id)return;if(!Object.hasOwn(MODELS,id))throw Error('Unknown orbital');scene.remove(root);release(root);root=new T.Group();for(const p of geometry(id))root.add(mesh(p));scene.add(root);current=id;canvas.setAttribute('aria-label','Вращаемая условная форма '+LABELS[id]);schedule();}
 try{
  renderer=adapters.makeRenderer?adapters.makeRenderer():new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));canvas=renderer.domElement;canvas.tabIndex=0;host.prepend(canvas);host.append(...Object.values(labels));
  scene=new T.Scene();scene.add(new T.HemisphereLight(0xe4f6ff,0x35485e,2.3));const light=new T.DirectionalLight(0xffffff,2.2);light.position.set(3,5,4);scene.add(light);camera=new T.PerspectiveCamera(38,1,.05,60);camera.up.set(0,0,1);controls=adapters.makeControls?adapters.makeControls(camera,canvas):new T.OrbitControls(camera,canvas);controls.enablePan=false;controls.enableDamping=false;controls.minDistance=3.0;controls.maxDistance=11;controls.addEventListener('change',schedule);
  root=new T.Group();scene.add(root);axes=new T.Group();for(const [i,color] of [0xf8a2a2,0xa4e4b7,0xa4c6ff].entries()){const g=new T.SphereGeometry(1,12,8),m=new T.Mesh(g,new T.MeshBasicMaterial({color}));m.scale.set(.012,.012,.012);m.scale.setComponent(i,1.72);axes.add(m);}scene.add(axes);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail();},{signal});observer=adapters.makeObserver?adapters.makeObserver(resize):new ResizeObserver(resize);observer.observe(host);reset();resize();select('s');ready=true;
 }catch(e){dispose();throw e;}
 return {select,reset,zoom(f){if(dead)return;const p=camera.position;const d=Math.max(3,Math.min(11,p.length()*f));p.setLength(d);controls.update();schedule();},rotate(dx,dy){if(dead)return;const p=camera.position;const r=p.length(),a=Math.atan2(p.y,p.x)+dx,b=Math.max(.08,Math.min(Math.PI-.08,Math.acos(p.z/r)+dy));p.set(r*Math.sin(b)*Math.cos(a),r*Math.sin(b)*Math.sin(a),r*Math.cos(b));controls.update();schedule();},axes(show){if(!dead){axes.visible=show;schedule();}},dispose,diagnostics(){return {current,dead,objects:root?.children.length,raf,position:camera?.position.toArray()};}};
}
