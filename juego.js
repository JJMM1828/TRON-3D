const elemento=id=>document.getElementById(id);
function iniciarJuego(){
  const vista=crearEscena(elemento('arena')),teclas=new Set();
  let partida=Circuito.crear(),estado='inicio',anterior=0,acumulado=0,audio,oscilador,volumen,activo=true,giroPendiente=0;
  const panel=elemento('panel'),accion=elemento('accion');
  function activarAudio(){
    if(!audio){
      audio=new AudioContext();oscilador=audio.createOscillator();volumen=audio.createGain();
      const filtro=audio.createBiquadFilter();filtro.frequency.value=210;oscilador.type='sawtooth';
      oscilador.connect(filtro);filtro.connect(volumen);volumen.connect(audio.destination);
      volumen.gain.value=0;oscilador.start();
    }
    audio.resume().catch(()=>{});
  }
  function tono(frecuencia,duracion,tipo='sine'){
    if(!activo||!audio)return;
    const fuente=audio.createOscillator(),ganancia=audio.createGain(),ahora=audio.currentTime;
    fuente.type=tipo;fuente.frequency.setValueAtTime(frecuencia,ahora);
    fuente.frequency.exponentialRampToValueAtTime(frecuencia*.35,ahora+duracion);
    ganancia.gain.setValueAtTime(.085,ahora);ganancia.gain.exponentialRampToValueAtTime(.001,ahora+duracion);
    fuente.connect(ganancia);ganancia.connect(audio.destination);fuente.start();fuente.stop(ahora+duracion);
    fuente.onended=()=>{fuente.disconnect();ganancia.disconnect();};
  }
  function cambiar(nuevo){
    estado=nuevo;teclas.clear();giroPendiente=0;acumulado=0;
    const textos={
      pausa:['En pausa','La arena está detenida. Continúa cuando estés listo.','CONTINUAR','EN PAUSA'],
      derrota:['Derrota','Tu moto ha chocado. Tiempo de supervivencia: '+partida.tiempo.toFixed(1)+' s.','VOLVER A CORRER','CARRERA FINALIZADA'],
      victoria:['Victoria','Eres el último piloto en la arena. Tiempo: '+partida.tiempo.toFixed(1)+' s.','VOLVER A CORRER','CARRERA FINALIZADA']
    };
    panel.hidden=nuevo==='carrera';elemento('datos').hidden=nuevo==='inicio';
    elemento('pausa').disabled=!['pausa','carrera'].includes(nuevo);
    elemento('pausa').textContent=nuevo==='pausa'?'▷':'Ⅱ';
    elemento('pausa').setAttribute('aria-label',nuevo==='pausa'?'Continuar':'Pausar');
    if(textos[nuevo]){
      const [titulo,mensaje,etiqueta,fase]=textos[nuevo];
      elemento('titulo').textContent=titulo;elemento('mensaje').textContent=mensaje;
      elemento('etiqueta').textContent=etiqueta;elemento('fase').textContent=fase;accion.focus();
    }else elemento('fase').textContent='EN CARRERA';
    if(volumen)volumen.gain.setTargetAtTime(activo&&nuevo==='carrera'?.033:0,audio.currentTime,.04);
  }
  function empezar(){
    activarAudio();
    if(estado!=='pausa'){vista.limpiar();partida=Circuito.crear();vista.dibujar(partida,0,true);tono(480,.17);}
    cambiar('carrera');accion.blur();anterior=performance.now();
  }
  function pausar(){if(estado==='pausa')empezar();else if(estado==='carrera')cambiar('pausa');}
  accion.onclick=empezar;elemento('pausa').onclick=pausar;
  function alternarSonido(){
    activarAudio();activo=!activo;elemento('sonido').textContent=activo?'♫':'×';
    const ayuda=activo?'Silenciar sonido':'Activar sonido';
    elemento('sonido').setAttribute('aria-label',ayuda);elemento('sonido').title=ayuda+' (M)';
    volumen.gain.setTargetAtTime(activo&&estado==='carrera'?.033:0,audio.currentTime,.04);
  }
  elemento('sonido').onclick=alternarSonido;
  const movimientos={KeyW:'acelerar',ArrowUp:'acelerar',KeyS:'frenar',ArrowDown:'frenar',
    KeyA:'izquierda',ArrowLeft:'izquierda',KeyD:'derecha',ArrowRight:'derecha'};
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(['Escape','KeyP','KeyM'].includes(e.code)){
      e.preventDefault();
      if(!e.repeat){if(e.code==='KeyM')alternarSonido();else pausar();}
      return;
    }
    const movimiento=movimientos[e.code];
    if(estado!=='carrera'||!movimiento)return;
    e.preventDefault();teclas.add(e.code);
    if(!e.repeat && (movimiento==='izquierda'||movimiento==='derecha'))giroPendiente=movimiento==='izquierda'?-1:1;
  });
  window.addEventListener('keyup',e=>teclas.delete(e.code));
  window.addEventListener('blur',()=>{if(estado==='carrera')cambiar('pausa');});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&estado==='carrera')cambiar('pausa');});
  const muestra=[[27,-8,27,27,2],[27,27,7,27,3]];
  partida.motos[1].tramos=muestra.map(([x,z,finX,finZ,rumbo])=>({x,z,finX,finZ,rumbo}));
  Object.assign(partida.motos[1],{x:7,z:27,rumbo:3});
  partida.motos[2].tramos=[{x:-50,z:-16,finX:-15,finZ:-16,rumbo:1}];
  Object.assign(partida.motos[2],{x:-15,z:-16,rumbo:1});
  vista.dibujar(partida,0,true);
  function fotograma(ahora){
    const dt=Math.min((ahora-(anterior||ahora))/1000,.12);anterior=ahora;
    if(estado==='carrera'){
      acumulado+=dt;
      while(acumulado>=1/120&&estado==='carrera'){
        acumulado-=1/120;
        if(giroPendiente&&Circuito.girar(partida.motos[0],giroPendiente)){giroPendiente=0;}
        const acelera=teclas.has('KeyW')||teclas.has('ArrowUp');
        const frena=teclas.has('KeyS')||teclas.has('ArrowDown');
        const bajas=Circuito.avanzar(partida,1/120,Number(acelera)-Number(frena));
        bajas.forEach(m=>{vista.estallar(m);tono(m.id?110:74,.48,'sawtooth');});
        if(partida.resultado)cambiar(partida.resultado);
      }
      const piloto=partida.motos[0];
      const efecto=(fin,nombre)=>fin>partida.tiempo?nombre+' '+Math.ceil(fin-partida.tiempo)+' s':'';
      elemento('efectos').textContent=[efecto(piloto.escudoHasta,'Escudo'),efecto(piloto.impulsoHasta,'Impulso')].filter(Boolean).join(' · ');
      elemento('velocidad').textContent=Math.round(partida.motos[0].velocidad*3.6);
      const rivales=partida.motos.slice(1);
      elemento('rivales').textContent=rivales.filter(m=>m.viva).length+' / '+rivales.length;
      if(oscilador)oscilador.frequency.setTargetAtTime(29+partida.motos[0].velocidad*1.9,audio.currentTime,.07);
    }
    vista.dibujar(partida,estado==='pausa'?0:dt);requestAnimationFrame(fotograma);
  }
  requestAnimationFrame(fotograma);
}
try{iniciarJuego();}catch(error){
  elemento('titulo').textContent='Error 3D';elemento('mensaje').textContent='No se pudo iniciar la arena. Comprueba que WebGL esté habilitado en el navegador y vuelve a abrir el juego.';
  elemento('accion').hidden=true;console.error(error);
}
