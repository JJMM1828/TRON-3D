function crearEscena(lienzo) {
  const T=THREE, mundo=new T.Scene(), camara=new T.PerspectiveCamera(78,1,0.07,700);
  const motor=new T.WebGLRenderer({canvas:lienzo,antialias:true,powerPreference:'high-performance'});
  motor.setPixelRatio(Math.min(devicePixelRatio,1.65));
  mundo.background=new T.Color(0x080d21); mundo.fog=new T.FogExp2(0x111633,0.0042);
  const caja=new T.BoxGeometry(1,1,1), objetos=new T.Group(), cabina=new T.Group();
  mundo.add(objetos,camara); camara.add(cabina);
  function material(color,brillo=false) {
    return brillo ? new T.MeshBasicMaterial({color}) : new T.MeshPhongMaterial({color,shininess:85,specular:0x7491b7});
  }
  function pieza(grupo,geo,mat,x,y,z,a,b,c) {
    const m=new T.Mesh(geo,mat); m.position.set(x,y,z); m.scale.set(a,b,c); grupo.add(m);return m;
  }
  function bloque(grupo,mat,x,y,z,a,b,c){return pieza(grupo,caja,mat,x,y,z,a,b,c);}
  const oscuro=material(0x132332),metal=material(0x294250),azul=material(0x55edff,true);
  mundo.add(new T.HemisphereLight(0xbedfff,0x251b44,1.2));
  const luna=new T.DirectionalLight(0xaac8ff,1.4);luna.position.set(-40,85,-40);mundo.add(luna);
  const papel=document.createElement('canvas');papel.width=papel.height=128;
  const pincel=papel.getContext('2d'),gradiente=pincel.createRadialGradient(64,64,0,64,64,64);
  gradiente.addColorStop(0,'#fff');gradiente.addColorStop(.16,'rgba(255,255,255,.52)');
  gradiente.addColorStop(.48,'rgba(255,255,255,.13)');gradiente.addColorStop(1,'rgba(255,255,255,0)');
  pincel.fillStyle=gradiente;pincel.fillRect(0,0,128,128);
  const textura=new T.CanvasTexture(papel);
  function halo(grupo,color,x,y,z,ancho,alto,opacidad) {
    const m=new T.Sprite(new T.SpriteMaterial({map:textura,color,transparent:true,opacity:opacidad,depthWrite:false,blending:T.AdditiveBlending}));
    m.position.set(x,y,z);m.scale.set(ancho,alto,1);grupo.add(m);return m;
  }
  const suelo=new T.ShaderMaterial({
    extensions:{derivatives:true},
    vertexShader:'varying vec3 punto; void main(){vec4 p=modelMatrix*vec4(position,1.);punto=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`varying vec3 punto;
      float rejilla(vec2 p){vec2 distancia=abs(fract(p-.5)-.5)/max(fwidth(p),vec2(.0001));return 1.-smoothstep(.1,1.18,min(distancia.x,distancia.y));}
      void main(){vec2 p=punto.xz;float lejos=length(cameraPosition.xz-p);
        vec3 color=vec3(.018,.043,.085)+vec3(.006,.025,.036)*exp(-lejos*.018);
        float borde=1.-smoothstep(71.8,72.2,max(abs(p.x),abs(p.y)));
        color+=borde*exp(-lejos*.016)*(vec3(.01,.32,.43)*rejilla(p/3.)+vec3(.02,.15,.23)*rejilla(p/15.));
        gl_FragColor=vec4(color,1.);}`
  });
  bloque(mundo,suelo,0,-.25,0,230,.5,230);
  let semilla=731;
  function azar(){semilla=(semilla*1664525+1013904223)>>>0;return semilla/4294967296;}
  const cielo=[],aristas=[],ventanas=[];
  for(let i=0;i<1800;i++) {
    const a=azar()*Math.PI*2,h=azar()*1.52,r=390;
    cielo.push(r*Math.cos(a)*Math.cos(h),r*Math.sin(h),r*Math.sin(a)*Math.cos(h));
  }
  function geometria(puntos){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(puntos,3));return g;}
  mundo.add(new T.Points(geometria(cielo),new T.PointsMaterial({color:0xa6d3ef,size:.38,fog:false})));
  const astro=document.createElement('canvas');astro.width=astro.height=512;
  const brocha=astro.getContext('2d');brocha.beginPath();brocha.arc(256,256,237,0,Math.PI*2);brocha.clip();
  const tonos=brocha.createLinearGradient(0,10,0,500);tonos.addColorStop(0,'#fff5e2');tonos.addColorStop(.28,'#ffa8aa');tonos.addColorStop(.66,'#f25b94');tonos.addColorStop(1,'#783478');
  brocha.fillStyle=tonos;brocha.fillRect(0,0,512,512);
  for(let y=232;y<512;y+=17)brocha.clearRect(0,y,512,2+(y-232)*.032);
  const disco=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(astro),transparent:true,depthWrite:false,fog:false}));
  disco.position.set(63,40,-258);disco.scale.set(60,60,1);disco.renderOrder=-3;mundo.add(disco);
  const corona=halo(mundo,0xff4d9a,63,39,-260,157,145,.48);corona.renderOrder=-4;
  const edificios=new T.InstancedMesh(caja,material(0x172039),176), matriz=new T.Matrix4();
  for(let i=0;i<176;i++) {
    const angulo=i*2.4,radio=108+azar()*90,x=Math.sin(angulo)*radio,z=Math.cos(angulo)*radio;
    const a=2+azar()*7,b=3+azar()**2*28,c=2+azar()*7;
    matriz.makeScale(a,b,c);matriz.setPosition(x,b/2,z);edificios.setMatrixAt(i,matriz);
    aristas.push(x-a/2,0,z-c/2,x-a/2,b,z-c/2,x-a/2,b,z-c/2,x+a/2,b,z-c/2);
    for(let y=1;y<b-1;y+=1.2)if(azar()>.37)ventanas.push(x-a/2+.3,y,z+c/2+.03,x+a/2-.3,y,z+c/2+.03);
  }
  mundo.add(edificios,new T.LineSegments(geometria(aristas),new T.LineBasicMaterial({color:0x514577})),new T.LineSegments(geometria(ventanas),new T.LineBasicMaterial({color:0x526088})));
  const riel=material(0x55cbdf,true);
  for(let i=0;i<4;i++){
    const lado=new T.Group();lado.rotation.y=i*Math.PI/2;mundo.add(lado);
    bloque(lado,oscuro,0,1.05,-72,145,2.1,.8);
    for(const y of [.32,1.95])bloque(lado,riel,0,y,-71.48,144,.09,.09);
    for(let x=-72;x<=72;x+=12){bloque(lado,metal,x,2,-72,1.25,4,1.8);bloque(lado,azul,x,2.85,-70.98,.28,1.3,.1);}
    const haz=new T.MeshBasicMaterial({color:0x478bdc,transparent:true,opacity:.042,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
    for(const x of [-48,0,48]){
      const columna=pieza(lado,new T.ConeGeometry(6.3,45,18,1,true),haz,x,26,-76,1,1,1);
      columna.rotation.z=Math.PI+(x<0?.16:-.16);halo(lado,0x439fff,x,3,-74,11,11,.6);
    }
  }
  const cilindro=new T.CylinderGeometry(1,1,1,12);
  for(const lado of [-1,1]){
    const ala=bloque(cabina,oscuro,lado*.57,-.51,-.86,.19,.19,1.05);ala.rotation.z=lado*.24;ala.rotation.y=lado*.28;
    const borde=bloque(cabina,azul,lado*.57,-.407,-.88,.028,.018,.96);borde.rotation.y=lado*.28;
    const puno=pieza(cabina,cilindro,metal,lado*.48,-.42,-.53,.083,.42,.083);puno.rotation.z=lado*1.12;
    for(let i=0;i<4;i++){const banda=pieza(cabina,cilindro,i===0?azul:oscuro,lado*(.39+i*.052),-.38-i*.02,-.53,.086,.019,.086);banda.rotation.z=lado*1.12;}
  }
  pieza(cabina,new T.SphereGeometry(1,8,6),oscuro,0,-.65,-.86,.34,.23,.59);
  bloque(cabina,azul,0,-.375,-1.04,.036,.016,.38);
  const tablero=material(0x143340,true);
  const pantalla=bloque(cabina,tablero,0,-.405,-.87,.34,.12,.025);pantalla.rotation.x=-.36;
  for(let i=0;i<9;i++)bloque(cabina,azul,-.13+i*.033,-.405,-.844,.019,.028+i*.002,.009);
  const rueda=new T.CylinderGeometry(.68,.68,.4,18), aro=new T.TorusGeometry(.47,.057,6,24);
  const modelos=[],muros=new Map(),chispas=[];
  function motoVisual(m) {
    const grupo=new T.Group(),luz=material(m.color,true);
    for(const z of [-.92,.92]){
      const neumatico=pieza(grupo,rueda,oscuro,0,.66,z,1,1,1);neumatico.rotation.z=Math.PI/2;
      for(const lado of [-1,1])pieza(grupo,aro,luz,lado*.213,.66,z,1,1,1).rotation.y=Math.PI/2;
    }
    pieza(grupo,new T.SphereGeometry(1,10,6),metal,0,.91,0,.48,.43,1.42);
    pieza(grupo,new T.SphereGeometry(1,10,6),oscuro,0,1.37,-.06,.29,.29,.35);
    bloque(grupo,luz,0,1.29,-.65,.25,.075,1.1);halo(grupo,m.color,0,.75,1.28,3.9,2,.8);
    objetos.add(grupo);return grupo;
  }
  const pinturas=[];
  const accesorios=new Map();
  const verde=material(0x75ffb6,true),oro=material(0xffc655,true),violeta=material(0xca85ff,true);
  const cristal=new T.MeshBasicMaterial({color:0xa654fc,opacity:.44,transparent:true,depthWrite:false});
  function insignia(puntos){
    const forma=new T.Shape();forma.moveTo(...puntos[0]);
    puntos.slice(1).forEach(p=>forma.lineTo(...p));forma.closePath();
    return new T.ExtrudeGeometry(forma,{depth:.14,bevelEnabled:false});
  }
  const escudo=insignia([[-.54,.52],[0,.72],[.54,.52],[.45,-.14],[0,-.66],[-.45,-.14]]);
  const rayo=insignia([[.14,.79],[-.5,-.06],[-.04,-.06],[-.17,-.78],[.52,.13],[.09,.13]]);
  const marco=new T.TorusGeometry(1,.045,6,48);
  function accesorio(o){
    const grupo=new T.Group();
    if(o.tipo){
      const protege=o.tipo==='escudo',color=protege?verde:oro;
      pieza(grupo,marco,color,0,0,0,1,1,1);
      pieza(grupo,protege?escudo:rayo,color,0,0,0,1,1,1);
    }else{
      const largo=Math.hypot(o.finX-o.x,o.finZ-o.z);
      const barrera=new T.Group();grupo.add(barrera);
      bloque(barrera,cristal,0,1.25,0,largo,2.5,.42);
      bloque(barrera,violeta,0,2.5,0,largo,.07,.48);
      for(const lado of [-1,1])bloque(barrera,violeta,lado*largo*.5,1.25,0,.09,2.5,.48);
      bloque(grupo,violeta,0,.055,0,largo,.09,.52);
      grupo.rotation.y=o.z===o.finZ?0:Math.PI/2;
    }
    objetos.add(grupo);accesorios.set(o,grupo);return grupo;
  }
  function actualizarAccesorios(p){
    const presentes=new Set([...p.objetos,...p.paredes]);
    for(const [o,g] of accesorios)if(!presentes.has(o)){objetos.remove(g);accesorios.delete(o);}
    for(const o of presentes){
      const g=accesorios.get(o)||accesorio(o);
      if(o.tipo){
        g.position.set(o.x,1.5+.18*Math.sin(p.tiempo*2.7+o.x),o.z);
        g.rotation.y=Math.atan2(p.motos[0].x-o.x,p.motos[0].z-o.z);
      }else{
        g.position.set((o.x+o.finX)/2,0,(o.z+o.finZ)/2);
        g.children[0].visible=p.tiempo>=o.desde;
      }
    }
  }
  function pintarTramo(t,m) {
    let pared=muros.get(t);
    if(!pared){
      if(!pinturas[m.id])pinturas[m.id]=[
        new T.MeshBasicMaterial({color:m.color,transparent:true,opacity:.62,depthWrite:false}),
        material(m.color,true),new T.MeshBasicMaterial({color:m.color,transparent:true,opacity:.105,depthWrite:false,blending:T.AdditiveBlending})];
      pared=new T.Group();const [vidrio,canto,resplandor]=pinturas[m.id];
      bloque(pared,vidrio,0,.8,0,.085,1.56,1);
      for(const y of [.12,.39,1.55])bloque(pared,canto,0,y,0,.12,y===.39?.025:.065,1);
      bloque(pared,resplandor,0,.034,0,1.55,.018,1);
      objetos.add(pared);muros.set(t,pared);
    }
    pared.position.set((t.x+t.finX)/2,0,(t.z+t.finZ)/2);
    pared.rotation.y=t.rumbo*Math.PI/2;pared.scale.z=Math.max(.01,Math.hypot(t.finX-t.x,t.finZ-t.z));
  }
  function limpiar(){
    muros.forEach(pared=>objetos.remove(pared));muros.clear();
    chispas.splice(0).forEach(c=>{mundo.remove(c.nube);c.nube.geometry.dispose();c.nube.material.dispose();});
  }
  function estallar(m){
    const puntos=[],velocidades=[];
    for(let i=0;i<72;i++){puntos.push(m.x,1,m.z);velocidades.push((azar()-.5)*15,azar()*10,(azar()-.5)*15);}
    const nube=new T.Points(geometria(puntos),new T.PointsMaterial({color:m.color,size:.3,map:textura,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    mundo.add(nube);chispas.push({nube,velocidades,edad:0});
  }
  let angulo=0;
  function dibujar(p,dt,reinicio=false) {
    actualizarAccesorios(p);
    const visibles=new Set(p.motos.flatMap(m=>m.tramos));
    for(const [t,pared] of muros)if(!visibles.has(t)){objetos.remove(pared);muros.delete(t);}
    for(const m of p.motos){
      if(m.id){if(!modelos[m.id])modelos[m.id]=motoVisual(m);const modelo=modelos[m.id];modelo.visible=m.viva;modelo.position.set(m.x,0,m.z);modelo.rotation.y=-m.rumbo*Math.PI/2;}
      for(const t of m.tramos)if(!muros.has(t)||['x','z','finX','finZ'].some(k=>muros.get(t).userData[k]!==t[k])){
        pintarTramo(t,m);Object.assign(muros.get(t).userData,{x:t.x,z:t.z,finX:t.finX,finZ:t.finZ});
      }
    }
    for(let i=chispas.length-1;i>=0;i--){const c=chispas[i];c.edad+=dt;
      if(c.edad>1.3){mundo.remove(c.nube);c.nube.material.dispose();c.nube.geometry.dispose();chispas.splice(i,1);continue;}
      const posicion=c.nube.geometry.attributes.position;
      for(let j=0;j<posicion.array.length;j+=3){posicion.array[j]+=c.velocidades[j]*dt;posicion.array[j+1]+=(c.velocidades[j+1]-9*c.edad)*dt;posicion.array[j+2]+=c.velocidades[j+2]*dt;}
      posicion.needsUpdate=true;c.nube.material.opacity=1-c.edad/1.3;
    }
    const m=p.motos[0],objetivo=-m.rumbo*Math.PI/2;
    let diferencia=Math.atan2(Math.sin(objetivo-angulo),Math.cos(objetivo-angulo));
    angulo=reinicio?objetivo:angulo+diferencia*(1-Math.exp(-18*dt));
    camara.rotation.order='YXZ';camara.rotation.set(-.052,angulo,reinicio?0:-.065*diferencia);
    camara.position.set(m.x,1.86+.015*Math.sin(p.tiempo*17),m.z);
    motor.render(mundo,camara);
  }
  function ajustar(){camara.aspect=innerWidth/innerHeight;camara.updateProjectionMatrix();motor.setSize(innerWidth,innerHeight,false);}
  ajustar();window.addEventListener('resize',ajustar);
  return {dibujar,limpiar,estallar};
}
