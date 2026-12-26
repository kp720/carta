// Reproductor independiente: basta con incluir este archivo en una página
(() => {
    const base = new URL('../', document.currentScript.src);   // carpeta raíz del sitio
    const ruta = r => new URL(r, base).href;
    const CLAVE = 'reproductor';

    const canciones = [
        ['Message_From_Home', 'Message From Home', 'Broadcast', 'albumBroadcast'],
        ['Amor_Amarillo', 'Amor Amarillo', 'Gustavo Cerati', 'albumCerati'],
        ['Take_Me_Home', 'Take Me Home', 'Pink Pantheress', 'albumPink'],
        ['Face_To_Face', 'Face To Face', 'Daft Punk', 'albumDaft'],
        ['Dead_Weight', 'Dead Weight', 'Jack Stauber', 'albumJack'],
        ['Estoy_Azulado', 'Estoy Azulado', 'Soda Stereo', 'albumSoda']
    ];

    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = ruta('css/reproductor.css');
    document.head.append(css);

    document.body.insertAdjacentHTML('beforeend', `
        <button id="btn-menu" aria-label="Abrir música">
            <img class="img_normal" src="${ruta('img/icono_cerrado.png')}" alt="">
            <img class="img_hover" src="${ruta('img/icono_abierto.png')}" alt="">
        </button>
        <div id="ventana" role="dialog" aria-label="Música de fondo">
            <div class="titulo"><span><strong>Music for my luv</strong></span></div>
            <div class="contenido">
                <div class="rejilla">${canciones.map(([, nombre, , portada], i) => `
                    <button class="opcion" data-i="${i}">
                        <div class="album">
                            <div class="vinilo"></div>
                            <img class="portada" src="${ruta(`img/${portada}.jpg`)}" alt="">
                        </div>
                        <span class="nombre">${nombre}</span>
                    </button>`).join('')}
                </div>
                <div id="estado">Elige un album</div>
                <div class="controles">
                    <button id="btn-pausa" title="Pausar / Reanudar">⏯</button>
                    <button id="btn-parar" title="Detener">⏹</button>
                    <span>🔈</span>
                    <input type="range" id="volumen" min="0" max="1" step="0.05">
                </div>
            </div>
        </div>`);

    const $ = id => document.getElementById(id);
    const opciones = document.querySelectorAll('.opcion');
    const audio = new Audio();
    audio.loop = true;
    let actual = null;

    const marcar = texto => {
        opciones.forEach((o, i) => o.classList.toggle('sonando', i === actual));
        $('estado').textContent = texto;
    };

    const reproducir = () => audio.play()
        .then(() => marcar('▶ Sonando: ' + canciones[actual][2]))
        .catch(() => {
            // El navegador bloqueó el inicio automático: sigue con el primer toque
            marcar('Toca la página para continuar');
            document.addEventListener('click', e => {
                if (!e.target.closest('#ventana') && actual !== null) reproducir();
            }, { once: true });
        });

    const poner = i => {
        actual = i;
        audio.src = ruta(`audio/music/${canciones[i][0]}.mp3`);
    };

    opciones.forEach(boton => boton.addEventListener('click', () => {
        poner(Number(boton.dataset.i));
        reproducir();
    }));

    $('btn-pausa').addEventListener('click', () => {
        if (actual === null) return;
        if (audio.paused) reproducir();
        else { audio.pause(); marcar('⏸ En pausa'); }
    });

    $('btn-parar').addEventListener('click', () => {
        audio.pause();
        audio.removeAttribute('src');
        actual = null;
        marcar('Elige un album');
    });

    $('btn-menu').addEventListener('click', () => {
        const abierta = $('ventana').classList.toggle('abierta');
        $('btn-menu').classList.toggle('activo', abierta);
    });

    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        $('ventana').classList.remove('abierta');
        $('btn-menu').classList.remove('activo');
    });

    // Recupera lo que sonaba en la página anterior
    let guardado = {};
    try { guardado = JSON.parse(sessionStorage.getItem(CLAVE)) || {}; } catch (e) {}

    audio.volume = guardado.volumen ?? 0.5;
    $('volumen').value = audio.volume;
    $('volumen').addEventListener('input', e => audio.volume = e.target.value);

    if (guardado.actual != null) {
        poner(guardado.actual);
        audio.addEventListener('loadedmetadata', () => audio.currentTime = guardado.segundo, { once: true });
        if (guardado.pausado) marcar('⏸ En pausa');
        else reproducir();
    }

    window.addEventListener('pagehide', () => {
        try {
            sessionStorage.setItem(CLAVE, JSON.stringify({
                actual, segundo: audio.currentTime, pausado: audio.paused, volumen: audio.volume
            }));
        } catch (e) {}
    });
})();