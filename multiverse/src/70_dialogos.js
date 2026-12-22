// =====================================================================
//  DIÁLOGOS (todos originales)
// =====================================================================
// [quien, frase]. Clave: los dos ids en orden alfabético.
const INTROS = {
  'boros|regente': [
    [['boros', 'Hueles a imperio. A disciplina. Qué aburrimiento.'], ['regente', 'He enterrado conquistadores mejores que tú.']],
    [['regente', 'Esta ciudad ya tiene dueño.'], ['boros', 'Entonces pelea por ella, y procura durar.']],
    [['boros', 'Dime que no vas a romperte al primer golpe.'], ['regente', 'Yo soy lo que rompe a los demás.']] ],
  'boros|tornado': [
    [['tornado', '¿Otro invasor? Con el día que llevo...'], ['boros', 'Tanta furia en algo tan pequeño. Me gusta.']],
    [['boros', 'Tu mente grita. La oigo desde aquí.'], ['tornado', 'Pues tápate los oídos, porque voy a gritar más.']],
    [['tornado', 'Tienes tres segundos para largarte.'], ['boros', 'He esperado años. Tres segundos no son nada.']] ],
  'ascua|boros': [
    [['ascua', 'Mi horno lleva tres mundos encendido. Tú serás el cuarto.'], ['boros', 'Entonces quema. Llevo años pasando frío.']],
    [['boros', 'Ese brazo pesa más que tú.'], ['ascua', 'Y pega más que los dos juntos.']],
    [['ascua', 'Bonita energía. ¿La vendes por kilos?'], ['boros', 'La regalo. Toda de golpe.']] ],
  'regente|tornado': [
    [['regente', 'Apártate, niña. Esto es una guerra.'], ['tornado', '¿Niña? Vale. Ahora es personal.']],
    [['tornado', 'Vuelas bien. A ver qué tal aterrizas.'], ['regente', 'Primero tendrás que alcanzarme.']],
    [['regente', 'Sin tus trucos no eres nada.'], ['tornado', 'Tengo una ciudad entera de trucos. Elige edificio.']] ],
  'ascua|regente': [
    [['regente', 'Una herrera. Me harás una corona nueva.'], ['ascua', 'Claro. Te tomo medidas con el puño.']],
    [['ascua', 'Mucho músculo. Poco temple.'], ['regente', 'Tu chatarra no aguantará un asalto.']],
    [['regente', 'Los tuyos ya se rindieron.'], ['ascua', 'Los míos están en el taller. Y yo no cierro hasta tarde.']] ],
  'ascua|tornado': [
    [['tornado', 'No necesito ayuda, así que quítate de en medio.'], ['ascua', 'No vengo a ayudar. Vengo a probar el brazo.']],
    [['ascua', 'Dicen que eres la más fuerte de aquí.'], ['tornado', 'Lo dicen porque lo soy. ¿Algo más?']],
    [['tornado', 'Apestas a humo.'], ['ascua', 'Es mi perfume. Se llama «ahora vas tú».']] ],
  'boros|boros':     [[['boros', 'Un reflejo. Por fin alguien a mi altura.'], ['boros', 'Solo uno saldrá de este cráter.']]],
  'regente|regente': [[['regente', 'Una copia. Qué insulto.'], ['regente', 'La copia eres tú, soldado.']]],
  'tornado|tornado': [[['tornado', '¿Yo tengo esa cara de mala leche?'], ['tornado', '¡Oye! ¡Eso iba a decirlo yo!']]],
  'ascua|ascua':     [[['ascua', '¿Quién ha copiado mis planos?'], ['ascua', 'Eso iba a preguntarte yo, imitación.']]]
};
const INTRO_ECO = { boros:['Eres hambre. Yo soy lo que queda cuando el hambre termina.', 'Hablas demasiado para ser una sombra.'], regente:['Tu imperio cabe dentro de mi silencio.', 'Entonces te lo arrancaré del pecho.'], tornado:['Tu poder. Tu rabia. Ahora son míos.', '¡Eso me lo devuelves AHORA MISMO!'], ascua:['Tu fuego ya no calienta. Yo soy la ceniza.', 'La ceniza se barre.'] };
const FRASES = {
  boros: {
    z:['¡Aguanta esto!', '¡Más rápido!', '¡No parpadees!'], x:['¡Arde!', '¡Desaparece!', '¡Luz y ceniza!'], c:['¡Ven aquí!', '¡Al suelo!'], canon:['¡Que se apaguen las estrellas!'],
    v:['¡Se acabó contenerse!', '¡Mira mi verdadero poder!'], ventaja:['¿Eso es todo lo que tienes?', 'Me estabas gustando.', 'Levántate. Aún no he terminado.'], apuro:['¡Sí! ¡Por fin una pelea de verdad!', 'Me haces daño... ¡no pares!'],
    parada:['Lento.', 'Lo he visto venir.'], reflejo:['Fallaste.'], combo:['¡Más! ¡Quiero más!', 'Así se hace.'], ruptura:['¡Suéltame!'], derrumbe:['Vuestra ciudad es de papel.'], gana:['Ha sido un buen combate. Casi.', 'Seguiré buscando a alguien digno.', 'Recuerda mi nombre, si es que despiertas.'], pierde:['Así que... esto es perder...'] },
  regente: {
    z:['¡Quédate quieto!', '¡Débil!', '¡Rómpete!'], x:['¡Fuera de mi camino!', '¡Se acabó el vuelo!'], c:['¡Arriba!', '¡Eres mío!'], canon:['¡Vas a sentir el peso de un imperio!'],
    v:['¡Basta de clemencia!', '¡Ahora lucho en serio!'], ventaja:['Ríndete. Es la única opción sensata.', 'Tu mundo caerá igual que tú.', 'Patético.'], apuro:['Esto... no significa nada.', '¡No caeré ante alguien como tú!'],
    parada:['Previsible.', 'Mala idea.'], reflejo:['Demasiado lento.'], combo:['¿Lo entiendes ahora?', 'Disciplina.'], ruptura:['¡Aparta!'], derrumbe:['Reconstruiréis lo que yo ordene.'], gana:['La victoria era un trámite.', 'Que alguien recoja esto.', 'Resististe más de lo previsto. Nada más.'], pierde:['Imposible... mi imperio...'] },
  tornado: {
    z:['¡Cómete esto!', '¡Lluvia de piedras!', '¡A ver si esquivas!'], x:['¡Quieto ahí!', '¡Te tengo!'], c:['¡A volar!', '¡Da vueltas!'], canon:['¡Te voy a tirar un edificio encima!'],
    v:['¡Ahora sí que me has enfadado!', '¡Nadie me gana! ¡Nadie!'], ventaja:['¿Ya estás cansado? Yo ni he empezado.', 'Qué pérdida de tiempo.', 'Bah. Creía que serías mejor.'], apuro:['¡Eso ha dolido, idiota!', '¡Ni se te ocurra sonreír!'],
    parada:['¡Ni me despeinas!', '¡Ja!'], reflejo:['Demasiado lento.'], combo:['¡Y otra, y otra!', '¿Quieres más?'], ruptura:['¡No me toques!'], derrumbe:['¡Ese no lo he roto yo!'], gana:['Lo de siempre. Yo hago todo el trabajo.', 'Y ahora, a casa. Tengo sueño.', '¿De verdad creías que ibas a ganar?'], pierde:['No... es... justo...'] },
  ascua: {
    z:['¡Martilleo!', '¡Al yunque!', '¡Y otro, y otro!'], x:['¡Colada!', '¡Va caliente!'], c:['¡Vapor!', '¡Detrás de ti!'], canon:['¡Fundición!'],
    v:['¡Fragua total!', '¡Válvulas abiertas!'], ventaja:['Te falta temple.', 'Eso tiene arreglo. Tú, no sé.', 'Podemos dejarlo aquí.'], apuro:['Vale... eso ha abollado algo.', 'Bien. Ahora sí he entrado en calor.'],
    parada:['¡Acero del bueno!', 'Ni un rasguño.'], reflejo:['Solo has pegado al humo.'], combo:['¡Al rojo vivo!', 'Así se trabaja el metal.'], ruptura:['¡Atrás, que quema!'], derrumbe:['Eso lo van a descontar de mi sueldo.'], gana:['Trabajo terminado. Pasa por caja.', 'Buen combate. Ponte hielo.', 'El fuego siempre tiene la última palabra.'], pierde:['Se me ha... apagado el horno...'] }
};
FRASES.eco = { z:['Tu ritmo. Mejor.'], x:['Tu luz. Más fría.'], c:['Tus pasos. Los conozco.'], canon:['Que se apague todo.'], v:['Yo soy tú. Sin límites.'], ventaja:['Mírate. Te estás borrando.', 'No hay nadie detrás de tus golpes.'], apuro:['¿Cómo... haces eso?', 'Eso no estaba... en ti.'], parada:['Ya lo sabía.'], combo:['Aprendo.'], ruptura:['Silencio.'], gana:['Ahora solo queda el eco.'], pierde:['Entonces... eras el original...'] };

const HISTORIA = {
  boros:   { ini:['La Grieta ha unido mil mundos en una sola ciudad.', 'Boros no ha venido a gobernarla. Ha venido a encontrar, por fin, un rival que le haga sudar.'], fin:['El Eco se deshace entre sus manos. La Grieta tiembla.', 'Al otro lado hay más mundos. Más rivales. Boros sonríe por primera vez en años, y salta.'] },
  regente: { ini:['La Grieta ha unido mil mundos en una sola ciudad.', 'Donde otros ven caos, El Regente ve una frontera sin defender. Y las fronteras se conquistan.'], fin:['El último eco se apaga. La ciudad guarda silencio.', 'El Regente planta los pies en el centro de la plaza. Nadie se atreve a decirle que se vaya.'] },
  tornado: { ini:['La Grieta ha unido mil mundos en una sola ciudad.', 'Y, cómo no, le toca arreglarlo a ella. Otra vez. En su día libre.'], fin:['Cierra la Grieta con un gesto, como quien cierra una puerta.', '«Listo. Y que nadie me llame hasta el lunes.» Detrás de ella, medio barrio sigue flotando.'] },
  ascua:   { ini:['La Grieta ha unido mil mundos en una sola ciudad.', 'A Ascua se le tragó el taller entero. Solo le quedó el horno que lleva por brazo, y muchas ganas de reclamar.'], fin:['El último golpe suelda el cielo, puntada a puntada de fuego.', 'Ascua se seca la frente y mira la cicatriz. «No es mi mejor soldadura. Pero aguantará.»'] }
};

// ---------- quién habla y cuándo ----------
let decirT = 0, subT = 0;
const nombreDe = (f)=> f.eco ? 'ECO' : PJ[f.pj].nombre;
const claveVoz = (f)=> f.eco ? 'eco' : f.pj;
const URGENTES = { canon:1, v:1, pierde:1, gana:1, intro:1 };
function subtitulo(quien, nombre, txt, col, dur){ const s = $('sub'); $('subNom').textContent = nombre; $('subNom').style.color = col; $('subTxt').textContent = txt; s.classList.remove('ver'); void s.offsetWidth; s.classList.add('ver'); subT = dur || (1.1 + txt.length*0.055); }
function decir(f, k, txt){
  if (!f) return; const F = FRASES[claveVoz(f)], L = F && F[k]; if (!txt && !L) return; const u = URGENTES[k];
  if (!u && (decirT > 0 || choque)) return; if (!u && f.cpu && Math.random() < 0.35) return;
  let t = txt; if (!t){ do t = elige(L); while (L.length > 1 && t === f.ultFrase); f.ultFrase = t; }
  decirT = u ? 3 : rand(4.5, 7.5); subtitulo(claveVoz(f), nombreDe(f), t, colDe(f)); habla(claveVoz(f), t, !!u);
}
function actDialogo(dt){ decirT = Math.max(0, decirT - dt); if (subT > 0){ subT -= dt; if (subT <= 0) $('sub').classList.remove('ver'); } }
// lo que pasa en la pelea dispara frases, gritos y lecciones del tutorial
function evento(n, f){
  if (typeof tutEvento === 'function') tutEvento(n, f);
  if (n === 'derrumbe'){ const q = Math.random() < 0.5 ? P1 : P2; if (q && !q.ko && Math.random() < 0.5) decir(q, 'derrumbe'); return; }
  if (!f) return; const p = { parada:0.5, reflejo:0.4, ruptura:0.7, persecucion:0.2 }[n]; if (p && Math.random() < p) decir(f, n);
  if (n === 'persecucion' || n === 'ruptura') sfx('grito_' + f.pj, 0.9, f);
}
