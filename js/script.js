const INTERVALO = 2000; // milisegundos entre fotos
const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const visor = document.querySelector('#visor');

// Indica si la persona está usando un carrusel (mouse, dedo o teclado)
function vigilar(el) {
  const estado = { mouse: false, toque: false, foco: false, hasta: 0 };
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') estado.mouse = true; });
  el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') estado.mouse = false; });
  el.addEventListener('touchstart', () => { estado.toque = true; }, { passive: true });
  ['touchend', 'touchcancel'].forEach(t => el.addEventListener(t, () => {
    estado.toque = false;
    estado.hasta = Date.now() + 1500;
  }));
  el.addEventListener('focusin', e => { estado.foco = e.target.matches(':focus-visible'); });
  el.addEventListener('focusout', () => { estado.foco = false; });
  return () => estado.mouse || estado.toque || estado.foco || Date.now() < estado.hasta || visor.open
    || (window.matchMedia('(max-width: 760px)').matches && !!el.closest('#fotografia, .mega'));
}

// Permite deslizar con el dedo
function deslizar(el, mover) {
  let x = null;
  el.addEventListener('touchstart', e => { x = e.touches[0].clientX; }, { passive: true });
  el.addEventListener('touchend', e => {
    const d = e.changedTouches[0].clientX - x;
    if (Math.abs(d) > 40) mover(d < 0 ? 1 : -1);
  });
}

// Carruseles en loop: Fotografía muestra 1 foto; Pósters muestra 2 y avanza hacia la derecha
document.querySelectorAll('.carrusel').forEach(carrusel => {
  const doble = carrusel.classList.contains('doble');
  const visibles = doble ? 2 : 1;
  const pista = carrusel.querySelector('.pista');
  const total = pista.children.length;
  [...pista.children].slice(0, visibles).forEach(img => {
    const copia = img.cloneNode();
    copia.setAttribute('aria-hidden', 'true');
    pista.append(copia);
  });
  let i = 0;
  const pintar = (animar = true) => {
    pista.style.transition = animar ? '' : 'none';
    pista.style.transform = `translateX(${-i * 100 / visibles}%)`;
  };
  const mover = dir => {
    if ((dir > 0 && i === total) || (dir < 0 && i === 0)) {
      i = dir > 0 ? 0 : total;
      pintar(false);
      pista.offsetWidth; // aplica el salto antes de animar
    }
    i += dir;
    pintar();
  };
  const enUso = vigilar(carrusel);
  carrusel.querySelector('.ant').addEventListener('click', () => mover(-1));
  carrusel.querySelector('.sig').addEventListener('click', () => mover(1));
    if (!carrusel.closest('.mega')) deslizar(carrusel, mover);
  if (!sinMovimiento) setInterval(() => {
    const quietoEnMovil = innerWidth <= 760 && carrusel.closest('#fotografia');
    if (!quietoEnMovil && !enUso() && !document.hidden) mover(doble ? -1 : 1);
  }, INTERVALO);
});

// Ampliar fotos de Fotografía e Ilustración
document.querySelectorAll('.carrusel:not(.doble) img, .mega-pista img, .obra img').forEach(img => {
  if (!img.hasAttribute('aria-hidden')) { img.tabIndex = 0; img.setAttribute('role', 'button'); }
  const abrir = () => {
    const grande = visor.querySelector('img');
    grande.src = img.src;
    grande.alt = img.alt;
    visor.showModal();
  };
  img.addEventListener('click', abrir);
  img.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); }
  });
});
visor.querySelector('button').addEventListener('click', () => visor.close());
visor.addEventListener('click', e => { if (e.target === visor) visor.close(); });

// Ilustración: la imagen sigue el cursor
if (!sinMovimiento) {
  document.querySelectorAll('.obra').forEach(obra => {
    const img = obra.querySelector('img');
    obra.addEventListener('mousemove', e => {
      const r = obra.getBoundingClientRect();
      img.style.translate = `${((e.clientX - r.left) / r.width - 0.5) * 8}% ${((e.clientY - r.top) / r.height - 0.5) * 8}%`;
    });
    obra.addEventListener('mouseleave', () => { img.style.translate = '0 0'; });
  });
}

// Videos para redes: se reproducen solos y sin sonido al llegar a ellos
const reels = document.querySelectorAll('.reels video');
reels.forEach(v => {
  v.muted = true;
  v.loop = true;
  v.playsInline = true;
});
const vigiaReels = new IntersectionObserver(entradas => {
  entradas.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) target.play().catch(() => {});
    else target.pause();
  });
}, { threshold: 0.4 });
reels.forEach(v => vigiaReels.observe(v));

// Videoclips: solo se reproduce uno a la vez
const clips = document.querySelectorAll('.clips video');
clips.forEach(v => v.addEventListener('play', () => clips.forEach(o => { if (o !== v) o.pause(); })));

// ---------- Animaciones ----------
// Divide un texto en letras para que aparezcan una por una
function separar(el, inicio = 0) {
  let n = 0;
  el.setAttribute('aria-label', el.innerText.replace(/\n/g, ' '));
  [...el.childNodes].forEach(nodo => {
    if (nodo.nodeType !== 3) return;
    const trozos = nodo.textContent.split(/(\s+)/).map(palabra => {
      if (!palabra.trim()) return document.createTextNode(palabra);
      const caja = document.createElement('span');
      caja.className = 'palabra';
      caja.setAttribute('aria-hidden', 'true');
      [...palabra].forEach(letra => {
        const s = document.createElement('span');
        s.className = 'letra';
        s.textContent = letra;
        s.style.animationDelay = `${inicio + n++ * 0.035}s`;
        caja.append(s);
      });
      return caja;
    });
    nodo.replaceWith(...trozos);
  });
}

const nombre = document.querySelector('.nombre');
if (!sinMovimiento) separar(nombre, 0.2);
// Tamaño del nombre: 180px en PC; en pantallas pequeñas se ajusta al ancho
const TAMANO_NOMBRE_PC = 240;
const ajustarNombre = () => {
  const ancho = nombre.parentElement.clientWidth;
  nombre.style.width = 'max-content'; // para medir solo el texto
  nombre.style.fontSize = '100px';
  const maximo = 98 * ancho / nombre.offsetWidth; // lo más grande que cabe
  nombre.style.width = '';
  nombre.style.fontSize = `${ancho > 760 ? Math.min(TAMANO_NOMBRE_PC, maximo) : maximo}px`;
};
ajustarNombre();
document.fonts.ready.then(ajustarNombre);
addEventListener('resize', ajustarNombre);

if (!sinMovimiento && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('animar');
  const observador = new IntersectionObserver(entradas => {
    entradas.filter(e => e.isIntersecting).forEach((e, orden) => {
      e.target.style.setProperty('--espera', `${Math.min(orden * 0.09, 0.55)}s`);
      e.target.classList.add('visible');
      observador.unobserve(e.target);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('section h2, footer h2, article h3').forEach(t => {
    separar(t);
    t.classList.add('titulo');
    observador.observe(t);
  });
  document.querySelectorAll('section p, .boton, .tira, .reels video, .clips video, .carrusel, .obra, footer a').forEach(el => {
    el.classList.add('aparece');
    observador.observe(el);
  });
  // Efecto de profundidad en la portada
  const fondo = document.querySelector('.fondo');
  addEventListener('scroll', () => { fondo.style.translate = `0 ${Math.min(scrollY, innerHeight) * 0.8}px`; }, { passive: true });
}

// Los videoclips empiezan desde cero al reproducirlos por primera vez
document.querySelectorAll('.clips video').forEach(v => {
  v.addEventListener('play', () => { v.currentTime = 0; }, { once: true });
});

// Parallax del video debajo de la portada
const tira = document.querySelector('.tira');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const moverTira = () => {
    const r = tira.getBoundingClientRect();
    const avance = Math.min(Math.max((innerHeight - r.top) / (innerHeight + r.height), 0), 1);
    tira.style.objectPosition = `50% ${(1 - avance) * 100}%`;
  };
  addEventListener('scroll', moverTira, { passive: true });
  addEventListener('resize', moverTira);
  moverTira();
}

// Carrusel de pósters: movimiento continuo, frenado suave, efecto con el mouse y ampliación
const SEGUNDOS_POR_IMAGEN = 4; // más alto = más lento
const FUERZA_MOUSE = 4;        // cuánto se mueve el póster con el cursor

document.querySelectorAll('.peek').forEach(peek => {
  const pista = peek.querySelector('.peek-pista');
  const fotos = [...pista.children];
  const n = fotos.length;
  const copiar = img => img.cloneNode();
  pista.prepend(...fotos.slice(-2).map(copiar));
  pista.append(...fotos.slice(0, 2).map(copiar));
  const todas = [...pista.children];
  pista.style.transition = 'none';

  const ampliar = img => {
    const grande = visor.querySelector('img');
    grande.src = img.src;
    grande.alt = img.alt;
    visor.showModal();
  };

  todas.forEach(img => {
    img.style.transition = 'translate .25s ease-out';
    img.style.cursor = 'zoom-in';
    img.addEventListener('click', () => ampliar(img));
    img.addEventListener('mousemove', e => {
      if (sinMovimiento) return;
      const r = img.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      img.style.translate = `${x * FUERZA_MOUSE}% ${y * FUERZA_MOUSE}%`;
    });
    img.addEventListener('mouseleave', () => img.style.translate = '0 0');
  });

  fotos.forEach(img => {
    img.tabIndex = 0;
    img.addEventListener('keydown', e => { if (e.key === 'Enter') ampliar(img); });
  });

  let posicion = 2;    // imagen que está en el centro
  let objetivo = null; // imagen en la que debe detenerse
  let velocidad = 1;
  let antes = null;

  const enUso = vigilar(peek);
  const mover = dir => objetivo = (objetivo ?? Math.round(posicion)) + dir;
  peek.querySelector('.ant').addEventListener('click', () => mover(-1));
  peek.querySelector('.sig').addEventListener('click', () => mover(1));
  deslizar(peek, mover);

  const animar = ahora => {
    const dt = antes === null ? 0 : Math.min((ahora - antes) / 1000, 0.05);
    antes = ahora;
    const usando = enUso();
    if (usando && objetivo === null) objetivo = Math.round(posicion); // la más visible

    if (objetivo !== null) {
      posicion += (objetivo - posicion) * Math.min(dt * 5, 1); // frenado suave
      velocidad = 0;
      if (!usando && Math.abs(objetivo - posicion) < 0.01) objetivo = null;
    } else {
      velocidad += (1 - velocidad) * Math.min(dt * 3, 1); // arranque suave
      posicion -= velocidad * dt / SEGUNDOS_POR_IMAGEN;
    }

    const vuelta = 2 + ((posicion - 2) % n + n) % n - posicion; // loop infinito
    posicion += vuelta;
    if (objetivo !== null) objetivo += vuelta;

    pista.style.transform = `translateX(${15 - posicion * 70}%)`;
    todas.forEach((img, k) => {
      const lejos = Math.min(Math.abs(k - posicion), 1);
      img.style.opacity = 1 - lejos * 0.55;
      img.style.scale = 1 - lejos * 0.08;
    });
    requestAnimationFrame(animar);
  };
  requestAnimationFrame(animar);
});









// ===== Sección de perfil animada con scroll =====
;(() => {
  const seccion = document.querySelector('.perfil');
  if (!seccion) return;
  const $$ = s => [...seccion.querySelectorAll(s)];
  const figura = seccion.querySelector('.perfil-figura');
  const foto = seccion.querySelector('.perfil-foto');
  const logos = $$('.orbita'), marcas = $$('.marca'), tools = $$('li'), textos = $$('.perfil-texto > *');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Avance (0 a 1) de un tramo del scroll, con suavizado
  const tramo = (p, a, b) => {
    const t = Math.min(Math.max((p - a) / (b - a), 0), 1);
    return t * t * (3 - 2 * t);
  };

  // Efecto "código": las letras cambian hasta formar la palabra
  function descifrar(texto) {
    const final = texto.dataset.final;
    let paso = 0;
    clearInterval(texto.reloj);
    texto.reloj = setInterval(() => {
      texto.textContent = [...final].map((c, i) =>
        i < paso || c === ' ' ? c : '01<>/{}#_;'[Math.floor(Math.random() * 11)]).join('');
      if (paso++ >= final.length) clearInterval(texto.reloj);
    }, 50);
  }
  marcas.forEach(m => { const t = m.querySelector('text'); t.dataset.final = t.textContent; });

  function pintar(p) {
    const movil = innerWidth <= 760;
    const alto = figura.offsetHeight, ancho = figura.offsetWidth;

    // 1. La foto sube
    foto.style.transform = `translateY(${(1 - tramo(p, 0, .24)) * (movil ? 45 : 85)}%)`;

    // 2. Los logos bajan, envuelven la foto y 3. se van hacia abajo
    logos.forEach((logo, i) => {
      const entra = tramo(p, .02 + i * .022, .2 + i * .022);
      const sale = tramo(p, .4 + i * .008, .5 + i * .008);
      const giro = p * 22 + i * 1.7;
      const x = Math.cos(giro) * ancho * .035;
      const y = -(1 - entra) * innerHeight * 1.2 + sale * innerHeight * 1.1 + Math.sin(giro) * alto * .025;
      logo.style.transform = `translate(${x}px, ${y}px) rotate(${(1 - entra) * -90}deg)`;
      logo.style.opacity = entra * (1 - sale);
    });

    // 4. Indicadores, uno por uno
    marcas.forEach((m, i) => {
      const activo = p > .5 + i * .036;
      if (activo === m.classList.contains('on')) return;
      m.classList.toggle('on', activo);
      if (activo && !quieto) descifrar(m.querySelector('text'));
    });

   // 5. La foto va a la derecha (en celular baja un poco de tamaño)
const mueve = tramo(p, .7, .82);
const dx = movil ? 0 : Math.min(innerWidth * .19, (innerWidth - ancho) / 2 - 40);
figura.style.transformOrigin = 'bottom center';
figura.style.transform = `translateX(${dx * mueve}px) scale(${1 - (movil ? 0.09 : 0) * mueve})`;
figura.style.translate = movil ? `0 ${(1 - mueve) * 17}svh` : '0 0';

    textos.forEach((el, i) => {
      const v = tramo(p, .75 + i * .04, .84 + i * .04);
      el.style.opacity = v;
      el.style.translate = `${(v - 1) * 60}px 0`;
      el.style.visibility = v ? 'visible' : 'hidden';
    });
    tools.forEach((li, i) => {
      const v = tramo(p, .77 + i * .022, .85 + i * .022);
      li.style.opacity = v;
      li.style.translate = `0 ${(1 - v) * 40}px`;
    });
  }

  // El movimiento sigue al scroll con un poco de inercia
  const meta = () => {
    const r = seccion.getBoundingClientRect();
    const recorrido = r.height - seccion.firstElementChild.offsetHeight;
    return quieto ? 1 : Math.min(Math.max(-r.top / recorrido, 0), 1);
  };
  let actual = meta(), pidiendo = false;
  const cuadro = () => {
    const destino = meta();
    actual += (destino - actual) * .14;
    if (Math.abs(destino - actual) < .0005) actual = destino;
    pintar(actual);
    pidiendo = actual !== destino;
    if (pidiendo) requestAnimationFrame(cuadro);
  };
  const pedir = () => { if (!pidiendo) { pidiendo = true; requestAnimationFrame(cuadro); } };
  if (quieto) seccion.style.height = '100svh';
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  pintar(actual);
})();



// ===== Franja lateral "IMAGINA & CREA" =====
;{
  const franja = document.createElement('div');
  franja.className = 'franja';
  franja.setAttribute('aria-hidden', 'true');
  const letras = [...'IMAGINA & CREA '].map(l => `<span>${l}</span>`).join('');
  // 12 frases: 6 a la vista y 6 de relevo para que el loop no se corte
  franja.innerHTML = '<div class="franja-cinta">' +
    `<div class="franja-frase">${letras}</div>`.repeat(12) + '</div>';
  document.body.append(franja);
}



// ===== Ondas de agua en la portada =====
;(() => {
    const header = document.querySelector('header');
    const img = header?.querySelector('.fondo');
    if (!img || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const FUERZA = 20;    // cuánto se deforma la imagen (píxeles)
    const DURACION = 1.5; // segundos que dura cada onda
    const MAX = 90;       // ondas al mismo tiempo

    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;top:0;left:0;pointer-events:none;opacity:0';
    const gl = canvas.getContext('webgl');
    if (!gl) return;

    const crear = (tipo, codigo) => {
        const s = gl.createShader(tipo);
        gl.shaderSource(s, codigo);
        gl.compileShader(s);
        return s;
    };
    const programa = gl.createProgram();
    gl.attachShader(programa, crear(gl.VERTEX_SHADER,
        'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }'));
    gl.attachShader(programa, crear(gl.FRAGMENT_SHADER, `
        precision mediump float;
        uniform sampler2D foto;
        uniform vec2 lienzo, medida;
        uniform vec3 ondas[${MAX}];
        void main() {
            vec2 px = vec2(gl_FragCoord.x, lienzo.y - gl_FragCoord.y);
            vec2 mover = vec2(0.);
            float luz = 0.;
            for (int i = 0; i < ${MAX}; i++) {
                float edad = ondas[i].z;
                if (edad < 0.) continue;
                vec2 d = px - ondas[i].xy;
                float r = length(d) + .001;
                float frente = r - edad * 260.;
                float ola = sin(frente * .09) * exp(-abs(frente) / 45.)
                          * max(0., 1. - edad / ${DURACION.toFixed(2)});
                mover += d / r * ola * ${FUERZA.toFixed(1)};
                luz += ola;
            }
            float escala = max(lienzo.x / medida.x, lienzo.y / medida.y);
            vec2 tam = medida * escala;
            vec2 uv = (px + mover - (lienzo - tam) / 2.) / tam;
            gl_FragColor = texture2D(foto, uv) + vec4(vec3(luz * .07), 0.);
        }`));
    gl.linkProgram(programa);
    gl.useProgram(programa);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(programa, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);

    const u = nombre => gl.getUniformLocation(programa, nombre);
    const ondas = [];
    const datos = new Float32Array(MAX * 3);
    let ultimo = null, activo = false;

    function cargar() {
        // reduce la foto si es muy grande para la tarjeta gráfica
        const k = Math.min(1, 2048 / Math.max(img.naturalWidth, img.naturalHeight));
        const copia = document.createElement('canvas');
        copia.width = img.naturalWidth * k;
        copia.height = img.naturalHeight * k;
        copia.getContext('2d').drawImage(img, 0, 0, copia.width, copia.height);

        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        try {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copia);
        } catch (e) {
            console.warn('Abre la página con Live Server para ver las ondas.');
            return;
        }
        gl.uniform2f(u('medida'), copia.width, copia.height);
        img.after(canvas);
        header.addEventListener('pointermove', agregar);
        header.addEventListener('pointerdown', agregar);
    }

    function agregar(e) {
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        if (e.type === 'pointermove' && ultimo && Math.hypot(x - ultimo.x, y - ultimo.y) < 35) return;
        ultimo = { x, y };
        ondas.push({ x, y, inicio: performance.now() });
        if (ondas.length > MAX) ondas.shift();
        if (!activo) {
            activo = true;
            requestAnimationFrame(dibujar);
        }
    }

    function dibujar() {
        const ahora = performance.now();
        while (ondas.length && (ahora - ondas[0].inicio) / 1000 > DURACION) ondas.shift();

        const w = img.offsetWidth, h = img.offsetHeight;
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
            canvas.style.width = w + 'px';
            canvas.style.height = h + 'px';
            gl.viewport(0, 0, w, h);
        }
        canvas.style.translate = img.style.translate; // sigue el parallax

        datos.fill(-1);
        ondas.forEach((o, i) => datos.set([o.x, o.y, (ahora - o.inicio) / 1000], i * 3));
        gl.uniform2f(u('lienzo'), w, h);
        gl.uniform3fv(u('ondas'), datos);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        activo = ondas.length > 0;
        canvas.style.opacity = activo ? 1 : 0;
        if (activo) requestAnimationFrame(dibujar);
    }

    if (img.complete && img.naturalWidth) cargar();
    else img.addEventListener('load', cargar, { once: true });
})();


// ===== Botón de menú para celular =====
;(() => {
    const nav = document.querySelector('nav');
    if (!nav) return;

    const rombos = [12.5, 69.5, 126.5, 183.5].map((x, i) =>
        `<polygon class="rombo" style="--i:${i}" points="${x},42 ${x + 12.5},54 ${x},73 ${x - 12.5},54"/>`
    ).join('');

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'boton-menu';
    boton.setAttribute('aria-label', 'Menú');
    boton.setAttribute('aria-expanded', 'false');
    boton.innerHTML = `
        <svg viewBox="0 0 196 115" aria-hidden="true">
            <defs>
                <radialGradient id="perla" cx="35%" cy="30%" r="75%">
                    <stop offset="0" stop-color="#fff"/>
                    <stop offset=".25" stop-color="#ff7a7a"/>
                    <stop offset=".6" stop-color="#e0001b"/>
                    <stop offset="1" stop-color="#6b0010"/>
                </radialGradient>
            </defs>
            <rect width="196" height="20"/>
            ${rombos}
            <rect y="95" width="196" height="20"/>
        </svg>`;
    nav.prepend(boton);
    nav.classList.add('con-boton');

    const abrir = abierto => {
        nav.classList.toggle('abierto', abierto);
        boton.setAttribute('aria-expanded', abierto);
    };
    boton.addEventListener('click', () => abrir(!nav.classList.contains('abierto')));
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => abrir(false)));
    document.addEventListener('click', e => { if (!nav.contains(e.target)) abrir(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') abrir(false); });
})();




// ===== Animaciones de la sección de contacto =====
;(() => {
    const seccion = document.querySelector('.tj');
    if (!seccion || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const escena = seccion.querySelector('.tj-escena');
    const titulo = seccion.querySelector('.tj-titulo');

    // Divide el título en letras
    titulo.setAttribute('aria-label', titulo.textContent);
    titulo.innerHTML = [...titulo.textContent.trim()]
        .map((l, i) => `<span class="tj-letra" style="--i:${i}" aria-hidden="true">${l}</span>`)
        .join('');
    seccion.querySelectorAll('.tj-botones a').forEach((a, i) => a.style.setProperty('--i', i));

    // Aparece al llegar a la sección
    seccion.classList.add('preparada');
    const vigia = new IntersectionObserver(([entrada]) => {
        if (!entrada.isIntersecting) return;
        seccion.classList.add('visible');
        vigia.disconnect();
    }, { threshold: .3 });
    vigia.observe(escena);

    // La foto sigue al cursor (o al dedo)
    let x = 0, y = 0, mx = 0, my = 0, activo = false;

    const mover = () => {
        mx += (x - mx) * .07;
        my += (y - my) * .07;
        escena.style.setProperty('--mx', mx.toFixed(4));
        escena.style.setProperty('--my', my.toFixed(4));
        activo = Math.abs(x - mx) + Math.abs(y - my) > .001;
        if (activo) requestAnimationFrame(mover);
    };
    const apuntar = (nx, ny) => {
        x = nx;
        y = ny;
        if (!activo) {
            activo = true;
            requestAnimationFrame(mover);
        }
    };

    seccion.addEventListener('pointermove', e => {
        const r = seccion.getBoundingClientRect();
        apuntar((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1);
    });
    seccion.addEventListener('pointerleave', () => apuntar(0, 0));
})();

// ===== Carrusel grande infinito =====
;(() => {
    const pista = document.querySelector('.mega-pista');
    if (!pista) return;

    const DURACION = 800; // milisegundos del movimiento
    let cuadro, pausa, actual, meta = null;

    const fotos = [...pista.querySelectorAll('img')];
    fotos.forEach(img => img.loading = 'eager');

    // Una copia de las fotos antes y otra después, para que nunca haya un borde
    const copia = img => {
        const c = img.cloneNode();
        c.alt = '';
        c.setAttribute('aria-hidden', 'true');
        c.removeAttribute('role');
        c.removeAttribute('tabindex');
        c.addEventListener('click', () => img.click()); // también se amplían
        return c;
    };
    pista.prepend(...fotos.map(copia));
    pista.append(...fotos.map(copia));

    // Ancho de una vuelta completa de 12 fotos
    const vuelta = () => fotos[0].offsetLeft - pista.firstElementChild.offsetLeft;

    // Devuelve la posición equivalente dentro del grupo del centro
    const centrar = x => {
        const v = vuelta();
        return ((x - v / 2) % v + v) % v + v / 2;
    };

    const mover = dir => {
        const paso = fotos[1].offsetLeft - fotos[0].offsetLeft;
        const inicio = meta === null ? pista.scrollLeft : actual;
        meta = (meta ?? inicio) + dir * paso; // permite varios clics seguidos
        let t0;

        cancelAnimationFrame(cuadro);
        pista.style.scrollSnapType = 'none';

        const animar = ahora => {
            t0 ??= ahora;
            const t = Math.min((ahora - t0) / DURACION, 1);
            const suave = 1 - Math.pow(1 - t, 3);
            actual = inicio + (meta - inicio) * suave;
            pista.scrollLeft = centrar(actual);
            if (t < 1) {
                cuadro = requestAnimationFrame(animar);
            } else {
                meta = null;
                pista.style.scrollSnapType = '';
            }
        };
        cuadro = requestAnimationFrame(animar);
    };

    // Al deslizar con el dedo, se recoloca cuando el movimiento termina
    pista.addEventListener('scroll', () => {
        clearTimeout(pausa);
        pausa = setTimeout(() => {
            if (meta !== null) return;
            const x = centrar(pista.scrollLeft);
            if (Math.abs(x - pista.scrollLeft) > 1) pista.scrollLeft = x;
        }, 150);
    });

    pista.scrollLeft = vuelta();

    document.querySelector('.mega-ant').addEventListener('click', () => mover(-1));
    document.querySelector('.mega-sig').addEventListener('click', () => mover(1));

    // Avanza solo y se detiene mientras la persona lo usa
    const enUso = vigilar(pista.parentElement);
    if (!sinMovimiento) setInterval(() => { if (!enUso() && !document.hidden) mover(1); }, INTERVALO);
})();






// ===== Carrusel de videos de YouTube =====
;(() => {
    const pista = document.querySelector('.ig-pista');
    if (!pista) return;

    // Pega aquí los links de tus 8 videos
    const LINKS = [
        'https://www.youtube.com/shorts/bjCTz-24ToA',
        'https://www.youtube.com/shorts/GCc7lWuDU6g',
        'https://www.youtube.com/shorts/bAa5S50pjy4',
        'https://www.youtube.com/shorts/bjCTz-24ToA',
        'https://www.youtube.com/watch?v=CODIGO00005',
        'https://www.youtube.com/watch?v=CODIGO00006',
        'https://www.youtube.com/watch?v=CODIGO00007',
        'https://www.youtube.com/watch?v=CODIGO00008'
    ];

    LINKS.forEach((link, i) => {
        const id = link.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/)?.[1];
        if (!id) return;
        const caja = document.createElement('div');
        caja.className = link.includes('/shorts/') ? 'ig-video short' : 'ig-video';
        caja.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1"
            title="Video ${i + 1}" loading="lazy"
            referrerpolicy="strict-origin-when-cross-origin"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
        pista.append(caja);
    });

    const mover = dir => {
        const videos = pista.children;
        if (videos.length < 2) return;
        const paso = videos[1].offsetLeft - videos[0].offsetLeft;
        const max = pista.scrollWidth - pista.clientWidth;
        let destino = pista.scrollLeft + dir * paso;
        if (dir > 0 && pista.scrollLeft >= max - 5) destino = 0;
        if (dir < 0 && pista.scrollLeft <= 5) destino = max;
        pista.scrollTo({ left: destino, behavior: 'smooth' });
    };

    document.querySelector('.ig-ant').addEventListener('click', () => mover(-1));
    document.querySelector('.ig-sig').addEventListener('click', () => mover(1));
})();

// Recarga los videos si cambia el ancho (girar el celular o usar el inspector)
;(() => {
    let ancho = innerWidth;
    let espera;
    addEventListener('resize', () => {
        clearTimeout(espera);
        espera = setTimeout(() => {
            if (innerWidth === ancho) return;
            ancho = innerWidth;
            document.querySelectorAll('.ig-video iframe').forEach(f => f.src = f.src);
        }, 400);
    });
})();