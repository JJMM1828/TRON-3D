const Circuito = (() => {
  const limite = 72;
  const velocidadMaximaNormal = 100 / 3.6;
  const rumbos = [[0,-1],[1,0],[0,1],[-1,0]];
  const salidas = [[0,44,0],[-24,2,1],[24,-24,3],[-38,-39,2],[46,26,0],[-48,32,1]];
  const colores = [0x35edff,0xff365d,0xff584a,0xfb326a,0xff7552,0xff4088];
  function crear() {
    return { tiempo:0, resultado:'', paredes:[],proximaPared:2, proximoObjeto:0,
      objetos:[],
      motos:salidas.map(([x,z,rumbo],id) => ({
      id,x,z,rumbo,color:colores[id],viva:true,velocidad:id ? 13+id : 13,
      tramos:[], recorrido:0, ultimoGiro:-10, proximaDecision:0,escudoHasta:0,impulsoHasta:0,desgaste:0
    })) };
  }
  function girar(moto, sentido) {
    if (!moto.viva || moto.recorrido-moto.ultimoGiro < 2.8) return false;
    moto.rumbo=(moto.rumbo+sentido+4)%4;
    moto.ultimoGiro=moto.recorrido;
    return true;
  }
  function distanciaRecta(x,z,t) {
    const dx=Math.max(Math.min(t.x,t.finX)-x,0,x-Math.max(t.x,t.finX));
    const dz=Math.max(Math.min(t.z,t.finZ)-z,0,z-Math.max(t.z,t.finZ));
    return Math.hypot(dx,dz);
  }
  function recortar(m) {
    const corte=m.recorrido-48+m.desgaste;
    while(m.tramos.length){
      const t=m.tramos[0],largo=Math.hypot(t.finX-t.x,t.finZ-t.z);
      if(t.inicio+largo<=corte){m.tramos.shift();continue;}
      if(corte>t.inicio){
        const [dx,dz]=rumbos[t.rumbo],avance=corte-t.inicio;
        t.x+=dx*avance;t.z+=dz*avance;t.inicio=corte;
      }
      break;
    }
  }
  function actualizarArena(p){
    p.objetos=p.objetos.filter(o=>o.fin>p.tiempo);
    p.paredes=p.paredes.filter(t=>t.fin>p.tiempo);
    const posicion=()=>Math.round(Math.random()*116-58);
    if(p.tiempo>=p.proximaPared){
      p.proximaPared=p.tiempo+3.5;
      const cantidadInicial=p.paredes.length;
      for(let i=0;i<80 && p.paredes.length<cantidadInicial+3;i++){
        const x=posicion(),z=posicion(),horizontal=Math.random()<.5,largo=10+Math.random()*10;
        const t={x,z,finX:x+(horizontal?largo:0),finZ:z+(horizontal?0:largo),desde:p.tiempo+1.5,fin:p.tiempo+11.5};
        if(Math.max(Math.abs(t.finX),Math.abs(t.finZ))>66)continue;
        if(p.motos.some(m=>m.viva&&distanciaRecta(m.x,m.z,t)<13)||p.objetos.some(o=>distanciaRecta(o.x,o.z,t)<4))continue;
        if(p.paredes.some(otra=>
          Math.max(t.x,otra.x)<=Math.min(t.finX,otra.finX)+3 &&
          Math.max(t.z,otra.z)<=Math.min(t.finZ,otra.finZ)+3))continue;
        p.paredes.push(t);
      }
    }
    if(p.tiempo>=p.proximoObjeto){
      p.proximoObjeto=p.tiempo+2;
      for(const tipo of ['escudo','impulso']){
        if(p.objetos.filter(o=>o.tipo===tipo).length>=2)continue;
        for(let i=0;i<30;i++){
          const x=posicion(),z=posicion();
          if(p.objetos.some(o=>Math.hypot(o.x-x,o.z-z)<7)||p.paredes.some(t=>distanciaRecta(x,z,t)<3)||
            p.motos.some(m=>Math.hypot(m.x-x,m.z-z)<5||m.tramos.some(t=>distanciaRecta(x,z,t)<2)))continue;
          p.objetos.push({tipo,x,z,fin:p.tiempo+3});break;
        }
      }
    }
  }
  function bloqueado(partida,moto,x,z) {
    if (Math.max(Math.abs(x),Math.abs(z)) >= limite-0.45) return true;
    if(partida.paredes.some(t=>partida.tiempo>=t.desde&&distanciaRecta(x,z,t)<.77))return true;
    for (const otra of partida.motos) {
      for (let i=otra.tramos.length-1;i>=0;i--) {
        const tramo=otra.tramos[i];
        if (otra===moto && i===otra.tramos.length-1 && tramo.rumbo===moto.rumbo) continue;
        const px=Math.max(Math.min(tramo.x,tramo.finX),Math.min(x,Math.max(tramo.x,tramo.finX)));
        const pz=Math.max(Math.min(tramo.z,tramo.finZ),Math.min(z,Math.max(tramo.z,tramo.finZ)));
        if (otra===moto && moto.recorrido-(tramo.inicio+Math.abs(px-tramo.x)+Math.abs(pz-tramo.z)) < 1.5) continue;
        if ((px-x)**2+(pz-z)**2 < 0.53**2) return true;
      }
    }
    return false;
  }
  function espacio(partida,moto,rumbo) {
    const [dx,dz]=rumbos[rumbo];
    for (let distancia=1;distancia<=24;distancia+=0.85) {
      if (bloqueado(partida,moto,moto.x+dx*distancia,moto.z+dz*distancia)) return distancia;
    }
    return 25;
  }
  function decidir(partida,moto) {
    if (partida.tiempo<moto.proximaDecision) return;
    moto.proximaDecision=partida.tiempo+0.15+Math.random()*0.12;
    const frente=espacio(partida,moto,moto.rumbo);
    if (frente>8 && Math.random()>0.045) return;
    const izquierda=espacio(partida,moto,(moto.rumbo+3)%4);
    const derecha=espacio(partida,moto,(moto.rumbo+1)%4);
    if (Math.max(izquierda,derecha)>frente || frente<6 || Math.max(izquierda,derecha)>18)
      girar(moto,izquierda+Math.random()*3>derecha+Math.random()*3 ? -1 : 1);
  }
  function avanzar(partida,dt,aceleracion) {
    if (partida.resultado) return [];
    partida.tiempo+=dt;
    actualizarArena(partida);
    for(const m of partida.motos)if(!m.viva&&m.tramos.length){m.desgaste+=18*dt;recortar(m);}
    const jugador=partida.motos[0];
    const velocidadMaxima=jugador.impulsoHasta>partida.tiempo ? 39 : velocidadMaximaNormal;
    jugador.velocidad=Math.max(7,Math.min(velocidadMaxima,jugador.velocidad+aceleracion*12*dt));
    const vivas=partida.motos.filter(m=>m.viva);
    vivas.filter(m=>m.id).forEach(m=>{m.velocidad=13+m.id+(m.impulsoHasta>partida.tiempo?10:0);decidir(partida,m);});
    const destinos=vivas.map(m=>{
      const [dx,dz]=rumbos[m.rumbo], paso=m.velocidad*dt;
      return {m,x:m.x+dx*paso,z:m.z+dz*paso,paso};
    });
    for(const d of destinos){
      partida.objetos=partida.objetos.filter(o=>{
        if(Math.hypot(d.x-o.x,d.z-o.z)>1.55)return true;
        if(o.tipo==='escudo')d.m.escudoHasta=partida.tiempo+6;
        else d.m.impulsoHasta=partida.tiempo+8;
        return false;
      });
    }
    const bajas=destinos.filter(d=>Math.max(Math.abs(d.x),Math.abs(d.z))>=limite-.45 ||
      (d.m.escudoHasta<=partida.tiempo && (bloqueado(partida,d.m,d.x,d.z) ||
      destinos.some(o=>o!==d && (d.x-o.x)**2+(d.z-o.z)**2<1.1**2)))).map(d=>d.m);
    for (const {m,x,z,paso} of destinos) {
      let tramo=m.tramos.at(-1);
      if (!tramo || tramo.rumbo!==m.rumbo) {
        tramo={x:m.x,z:m.z,finX:m.x,finZ:m.z,rumbo:m.rumbo,inicio:m.recorrido};
        m.tramos.push(tramo);
      }
      tramo.finX=m.x=x; tramo.finZ=m.z=z; m.recorrido+=paso;
      recortar(m);
    }
    bajas.forEach(m=>m.viva=false);
    if (!jugador.viva) partida.resultado='derrota';
    else if (partida.motos.slice(1).every(m=>!m.viva)) partida.resultado='victoria';
    return bajas;
  }
  return {crear,girar,avanzar,limite};
})();
