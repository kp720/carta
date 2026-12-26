const COLUMNAS = 12, FILAS = 7;            // las casillas que trae la imagen
const ANCHO_TABLERO = 588, ALTO_TABLERO = 322;
const ANCHO_CASILLA = ANCHO_TABLERO / COLUMNAS;
const ALTO_CASILLA = ALTO_TABLERO / FILAS;
const MARGEN_X = 26, MARGEN_Y = 34;

// Nitidez: el juego se dibuja 3 veces más grande (1920 x 1080)
const ESCALA = 3;

// Nivel: cuántos enemigos salen en cada oleada y cada cuántos milisegundos
const OLEADAS = [
    { enemigos: 5,  cada: 6000 },
    { enemigos: 10,  cada: 4000 },
    { enemigos: 15,  cada: 3000 },
    { enemigos: 25, cada: 1000 }
];
const CALMA_MS = 5000;   // tiempo antes de cada oleada
const MENSAJE_VICTORIA = '¡Ganaste! Felicidades (⋆ˆ ³ ˆ)♥';

// Daño a las defensas
const MORDIDA_MS = 1000;      // un mordisco por segundo

// Unidades: costo en peces y mordiscos que aguantan
const TIPOS = {
    foca:     { icono: '🦭', costo: 100, vida: 4,  color: 0xffc800 },
    pinguino: { icono: '🐧', costo: 50, vida: 4,  color: 0x3498db },
    nuez:     { icono: '🌰', costo: 50, vida: 16, color: 0x8d5524 },
    patata:   { icono: '🥔', costo: 25, vida: 4,  color: 0x7a6652 }
};

// Economía: los peces solo salen de los pingüinos (y de vencer enemigos)
const PECES_INICIALES = 100;
const PRIMER_PEZ_MS = 4000;   // primera pesca de cada pingüino
const PESCA_MS = 18000;        // las siguientes
const VALOR_PEZ = 50;
const ARMADO_MS = 10000;
const RADIO_EXPLOSION = 50;
const PEZ_DURA_MS = 7000;     // si no lo tocas, se va
const PECES_POR_ENEMIGO = 10;
const PEZ_NATURAL_MS = 15000; // cada cuánto entra un pez por un lado

class Nivel extends Phaser.Scene {
      preload() {
        this.load.image('fondo', '../img/fondo.png');   // 1920 x 1080
        // Si estos archivos no existen, se usan figuras de colores
        this.load.image('foca', '../img/spriteFoca.png');
        this.load.image('pinguino', '../img/pescador.png');
        // Nuez: nuez[estado]_[cara].png (1 sana, 2 mordida, 3 a punto de caer)
        this.load.image('nuez', '../img/nuez1_1.png');
        for (let estado = 1; estado <= 3; estado++) {
            for (let cara = 1; cara <= 3; cara++) {
                this.load.image(`nuez${estado}_${cara}`, `../img/nuez${estado}_${cara}.png`);
            }
        }
        this.load.atlas('patata', '../img/patata.png', '../js/patata.json');
        this.load.image('pez', '../img/spritePecesin.png');
        this.load.image('enemigo', '../img/enemigo.png');
        // Assets del repo phaser-pvz (son de PopCap: solo para uso privado)
        this.load.atlas('pvz', '../img/sprites.png', '../js/sprites.json');
        this.load.audio('salto', '../audio/effects/salto.wav');
        this.load.audio('recoger', '../audio/effects/wow.wav');
        this.load.audio('disparo', '../audio/effects/pea_shoot.mp3');
        this.load.audio('golpe', '../audio/effects/splat.mp3');
        this.load.audio('aviso', '../audio/effects/zombies_are_coming.mp3');
        this.load.audio('musica', '../audio/music/fondo.mp3');
        for (const nombre of ['foca', 'pinguino', 'nuez', 'patata', 'pala']) {
        this.load.image(`icono_${nombre}`, `../img/icono_${nombre}.png`);
}
    }

    create() {
        this.cameras.main.setOrigin(0, 0).setZoom(ESCALA);
        this.enemigos = [];
        this.defensas = [];
        this.balas = [];
        this.terminado = false;
        this.pausado = false;
        this.letreroPausa = this.add.text(320, 180, 'En pausa',
            { fontSize: '32px', stroke: '#000', strokeThickness: 6, resolution: ESCALA })
            .setOrigin(0.5).setDepth(5).setVisible(false);

        // El fondo cubre toda la pantalla, con el borde ya dibujado
        this.add.image(0, 0, 'fondo').setOrigin(0).setDisplaySize(640, 360);

        for (let fila = 0; fila < FILAS; fila++) {
            for (let col = 0; col < COLUMNAS; col++) {
                const x = MARGEN_X + col * ANCHO_CASILLA + ANCHO_CASILLA / 2;
                const y = MARGEN_Y + fila * ALTO_CASILLA + ALTO_CASILLA / 2;

                // Zona invisible para detectar el toque
                const casilla = this.add.zone(x, y, ANCHO_CASILLA, ALTO_CASILLA)
                    .setInteractive();

                casilla.on('pointerdown', () => this.colocar(casilla, x, y, fila));
            }
        }

        if (this.textures.exists('pvz')) {
            // Son dibujos muy chicos: así se ven pixelados en vez de borrosos
            this.textures.get('pvz').setFilter(Phaser.Textures.FilterMode.NEAREST);

            if (!this.anims.exists('caminar')) {
                this.anims.create({
                    key: 'caminar',
                    frames: ['zombie1.png', 'zombie2.png', 'zombie3.png']
                        .map(frame => ({ key: 'pvz', frame })),
                    frameRate: 5,
                    repeat: -1
                });
            }
        }

        this.crearAnimacionesPatata();

        this.peces = PECES_INICIALES;
        if (this.textures.exists('pez')) {
            const icono = this.add.image(MARGEN_X + 12, 18, 'pez');
            icono.setScale(Math.min(24 / icono.width, 24 / icono.height));
        }
        this.marcador = this.add.text(MARGEN_X + 28, 8, '', { fontSize: '20px', resolution: ESCALA });
        this.cambiarPeces(0);
        this.crearBotones();

        this.pecesNaturales = this.time.addEvent({
            delay: PEZ_NATURAL_MS,
            loop: true,
            callback: () => this.pezNatural()
        });

        this.todosFuera = false;   // ya salió el último enemigo del nivel
        this.anunciar('Prepárate...');
        this.reloj = this.time.delayedCall(CALMA_MS, () => this.iniciarOleada(0));
        if (this.cache.audio.exists('musica')) {
            const musica = this.sound.get('musica')
                || this.sound.add('musica', { loop: true, volume: 0.2 });
            if (!musica.isPlaying) musica.play();
        }
    }
    // Botón con imagen; si no existe, usa el texto de respaldo
    crearBoton(x, nombre, texto, respaldo) {
        const hayIcono = this.textures.exists(`icono_${nombre}`);
        const boton = this.add.text(x, 6, hayIcono ? texto : `${respaldo} ${texto}`.trim(), {
            fontSize: '18px', backgroundColor: '#5a4a4a', resolution: ESCALA,
            padding: { left: hayIcono ? 34 : 10, right: 8, top: 3, bottom: 3 }
        }).setInteractive();

        if (hayIcono) {
            const icono = this.add.image(x + 18, 19, `icono_${nombre}`);
            icono.setScale(Math.min(26 / icono.width, 26 / icono.height));
        }
        return boton;
    }

    // Botones de arriba para elegir qué colocar
    crearBotones() {
        this.seleccion = 'foca';
        const botones = {};
        Object.entries(TIPOS).forEach(([clave, tipo], i) => {
            const boton = this.crearBoton(145 + i * 84, clave, `${tipo.costo}`, tipo.icono);
            boton.on('pointerdown', () => {
                this.seleccion = clave;
                Object.values(botones).forEach(b => b.setBackgroundColor('#5a4a4a'));
                boton.setBackgroundColor('#2e8b57');
            });
            botones[clave] = boton;
        });

        // Pala: quita la unidad que toques (no devuelve peces)
        const pala = this.crearBoton(490, 'pala', '', 'Pala');
        pala.on('pointerdown', () => {
            if (this.pausado) return;
            this.seleccion = 'pala';
            Object.values(botones).forEach(b => b.setBackgroundColor('#5a4a4a'));
            pala.setBackgroundColor('#2e8b57');
        });
        botones.pala = pala;

        this.botonPausa = this.add.text(575, 6, '⏸',
            { fontSize: '18px', padding: { x: 10, y: 3 }, backgroundColor: '#5a4a4a', resolution: ESCALA })
            .setInteractive();
        this.botonPausa.on('pointerdown', () => this.alternarPausa());
        botones.foca.setBackgroundColor('#2e8b57');
    }

    alternarPausa() {
        if (this.terminado) return;
        this.pausado = !this.pausado;
        this.time.paused = this.pausado;   // oleadas, pesca y caducidad

        if (this.pausado) {
            this.tweens.pauseAll();
            this.anims.pauseAll();
            this.sound.pauseAll();
        } else {
            this.tweens.resumeAll();
            this.anims.resumeAll();
            this.sound.resumeAll();
        }
        this.botonPausa.setText(this.pausado ? '▶' : '⏸');
        this.letreroPausa.setVisible(this.pausado);
        document.getElementById('menu-pausa').hidden = !this.pausado;
    }
    colocar(casilla, x, y, fila) {
        if (this.terminado || this.pausado) return;

        if (this.seleccion === 'pala') {
            if (!casilla.ocupada) return;
            casilla.defensa.destroy();
            casilla.ocupada = false;
            return;
        }
        if (casilla.ocupada) return;
        const tipo = TIPOS[this.seleccion];
        if (this.peces < tipo.costo) return this.faltanPeces();
        this.cambiarPeces(-tipo.costo);
        casilla.ocupada = true;

        const defensa = this.crearFigura(this.seleccion, x, y,
            () => this.add.circle(x, y, 18, tipo.color));
        defensa.tipo = this.seleccion;
        defensa.fila = fila;
        defensa.vida = tipo.vida;
        defensa.casilla = casilla;
        casilla.defensa = defensa;
        defensa.espera = { pinguino: PRIMER_PEZ_MS, patata: ARMADO_MS }[defensa.tipo] || 0;
        if (defensa.tipo === 'nuez') this.cambiarCara(defensa);   // cara inicial al azar
        this.defensas.push(defensa);
    }

    // Crea un pez que se recoge tocándolo y se va si no lo tocas
    crearPez(x, y) {
        const pez = this.crearFigura('pez', x, y,
            () => this.add.text(x, y, '🐟', { fontSize: '24px', resolution: ESCALA })
                .setOrigin(0.5))
            .setDepth(2).setInteractive();

        const expira = this.time.delayedCall(PEZ_DURA_MS, () => pez.destroy());
        pez.once('pointerdown', () => {
            if (this.terminado || this.pausado) return;
            expira.remove();
            this.recoger(pez);
        });
        return pez;
    }

    // El pez vuela al contador y ahí se suman los peces
    recoger(pez) {
        this.sonar('recoger');
        pez.disableInteractive().setDepth(4);
        this.tweens.killTweensOf(pez);
        this.tweens.add({
            targets: pez,
            x: MARGEN_X + 12, y: 18, angle: 360,
            scaleX: pez.scaleX * 0.5, scaleY: pez.scaleY * 0.5,
            duration: 600, ease: 'Cubic.in',
            onComplete: () => {
                pez.destroy();
                this.cambiarPeces(VALOR_PEZ);
                this.tweens.add({ targets: this.marcador, scale: 1.3, duration: 100, yoyo: true });
            }
        });
    }

    // El pez salta a un lado del pingüino
    pescar(pinguino) {
        const lado = Phaser.Math.Between(0, 1) ? 1 : -1;
        const pez = this.crearPez(pinguino.x, pinguino.y);
        this.tweens.add({ targets: pez, x: pinguino.x + lado * 26, y: pinguino.y + 10,
            duration: 500, ease: 'Back.out' });
    }

    // Salta desde abajo o desde arriba del escenario
    pezNatural() {
        const abajo = Phaser.Math.Between(0, 1) === 0;
        const x = Phaser.Math.Between(MARGEN_X + 40, MARGEN_X + ANCHO_TABLERO - 80);
        const destino = abajo ? Phaser.Math.Between(250, 320) : Phaser.Math.Between(70, 140);
        const pez = this.crearPez(x, abajo ? 385 : -25);

        this.sonar('salto');
        pez.setAngle(abajo ? -60 : 60);
        this.tweens.add({ targets: pez, x: x + 40, angle: 0, duration: 900 });
        this.tweens.add({ targets: pez, y: destino, duration: 900, ease: 'Back.out' });
    }

    iniciarOleada(numero) {
        const oleada = OLEADAS[numero];
        const esUltima = numero === OLEADAS.length - 1;
        let faltan = oleada.enemigos;

        if (numero === 0) this.sonar('aviso');
        this.anunciar(esUltima ? '¡Última oleada!' : `Oleada ${numero + 1}`);

        this.reloj = this.time.addEvent({
            delay: oleada.cada,
            repeat: oleada.enemigos - 1,
            callback: () => {
                this.crearEnemigo();
                faltan--;
                if (faltan > 0) return;

                if (esUltima) this.todosFuera = true;
                else this.reloj = this.time.delayedCall(CALMA_MS, () => this.iniciarOleada(numero + 1));
            }
        });
    }

    sonar(clave) {
        if (this.cache.audio.exists(clave)) this.sound.play(clave, { volume: 0.4 });
    }

    anunciar(texto) {
        const letrero = this.add.text(320, 180, texto,
            { fontSize: '32px', stroke: '#000', strokeThickness: 6, resolution: ESCALA })
            .setOrigin(0.5).setDepth(2);
        this.time.delayedCall(2000, () => letrero.destroy());
    }

    // Usa la imagen si existe; si no, la figura de respaldo
    crearFigura(clave, x, y, respaldo) {
        if (!this.textures.exists(clave)) return respaldo().setDepth(1);

        const imagen = this.add.sprite(x, y, clave).setDepth(1);
        imagen.setScale(Math.min(42 / imagen.width, 42 / imagen.height));
        return imagen;
    }

    cambiarPeces(cantidad) {
        this.peces += cantidad;
        this.marcador.setText(this.textures.exists('pez') ? `${this.peces}` : `🐟 ${this.peces}`);
    }

    faltanPeces() {
        this.marcador.setColor('#ff6b6b');
        this.time.delayedCall(400, () => this.marcador.setColor('#ffffff'));
    }

    crearEnemigo() {
        const fila = Phaser.Math.Between(0, FILAS - 1);
        const x = MARGEN_X + COLUMNAS * ANCHO_CASILLA;   // borde derecho
        const y = MARGEN_Y + fila * ALTO_CASILLA + ALTO_CASILLA / 2;
        const enemigo = this.textures.exists('pvz')
            ? this.add.sprite(x, y, 'pvz', 'zombie1.png').setScale(1.1).setDepth(1).play('caminar')
            : this.crearFigura('enemigo', x, y,
                () => this.add.rectangle(x, y, 30, 30, 0x8e44ad));
        enemigo.fila = fila;
        enemigo.vida = 10;
        enemigo.mordida = MORDIDA_MS;   // tiempo para el siguiente mordisco
        this.enemigos.push(enemigo);
    }

    update(tiempo, delta) {
        if (this.terminado || this.pausado) return;

        this.disparar(delta);
        this.moverBalas(delta);

        for (const enemigo of this.enemigos) {
            if (!enemigo.active) continue;   // ya explotó
            const foca = this.defensas.find(d => d.active && d.fila === enemigo.fila
                && enemigo.x > d.x - 5 && enemigo.x - d.x < 28);

            if (foca && foca.armada) {
                this.explotar(foca);
            } else if (foca) {
                this.morder(enemigo, foca, delta);   // se detiene a morder
            } else {
                enemigo.mordida = MORDIDA_MS;
                enemigo.x -= 20 * delta / 1000;      // 30 píxeles por segundo
            }
            if (enemigo.x < MARGEN_X) this.terminar('Perdiste\nToca para reintentar');
        }

        this.defensas = this.defensas.filter(d => d.active);

        if (this.todosFuera && this.enemigos.length === 0) {
            this.terminar(MENSAJE_VICTORIA);
        }
    }

    morder(enemigo, foca, delta) {
        enemigo.mordida -= delta;
        if (enemigo.mordida > 0) return;
        enemigo.mordida = MORDIDA_MS;

        foca.vida--;
        foca.setAlpha(0.4);   // parpadea
        this.time.delayedCall(150, () => foca.setAlpha(1));

        if (foca.tipo === 'nuez') this.cambiarCara(foca);

        if (foca.vida <= 0) {
            foca.casilla.ocupada = false;   // la casilla queda libre
            foca.destroy();
        }
    }

    // Elige una cara al azar, solo al colocarla o al cambiar de estado
    cambiarCara(nuez) {
        const parte = nuez.vida / TIPOS.nuez.vida;
        const estado = parte > 2 / 3 ? 1 : parte > 1 / 3 ? 2 : 3;
        if (estado === nuez.estado) return;
        nuez.estado = estado;

        const clave = `nuez${estado}_${Phaser.Math.Between(1, 3)}`;
        if (!this.textures.exists(clave) || !nuez.setTexture) return;

        nuez.setTexture(clave);
        nuez.setScale(Math.min(42 / nuez.width, 42 / nuez.height));
    }

    crearAnimacionesPatata() {
        if (!this.textures.exists('patata') || this.anims.exists('spudow')) return;
        this.textures.get('patata').setFilter(Phaser.Textures.FilterMode.NEAREST);

        const crear = (key, nombres, frameRate, repeat) => this.anims.create({
            key, frameRate, repeat,
            frames: nombres.map(frame => ({ key: 'patata', frame }))
        });
        crear('patataSale', ['sale1', 'sale2', 'sale3'], 8, 0);
        crear('patataLista', ['lista1', 'lista2'], 3, -1);
        crear('spudow', [1, 2, 3, 4, 5, 6, 7, 8].map(n => `boom${n}`), 10, 0);
    }

    armar(patata) {
        patata.armada = true;
        if (patata.setFillStyle) patata.setFillStyle(0xff5533);   // sin imagen: se pone roja
        else patata.play('patataSale').chain('patataLista');
    }

    explotar(patata) {
        for (const enemigo of this.enemigos) {
            if (!enemigo.active || enemigo.fila !== patata.fila
                || Math.abs(enemigo.x - patata.x) > RADIO_EXPLOSION) continue;
            enemigo.vida = 0;
            enemigo.destroy();
            this.cambiarPeces(PECES_POR_ENEMIGO);
        }

        if (this.textures.exists('patata')) {
            const boom = this.add.sprite(patata.x, patata.y + 18, 'patata', 'boom1')
                .setOrigin(40 / 112, 57 / 60).setScale(1.5).setDepth(3);
            boom.once('animationcomplete', () => boom.destroy());
            boom.play('spudow');
        }

        this.cameras.main.shake(200, 0.005);
        this.sonar('golpe');

        patata.casilla.ocupada = false;
        patata.destroy();
    }

    disparar(delta) {
        for (const defensa of this.defensas) {
            if (defensa.tipo === 'nuez') continue;   // solo aguanta

            defensa.espera -= delta;
            if (defensa.espera > 0) continue;

            if (defensa.tipo === 'patata') {
                if (!defensa.armada) this.armar(defensa);
                continue;
            }

            if (defensa.tipo === 'pinguino') {
                this.pescar(defensa);
                defensa.espera = PESCA_MS;
                continue;
            }

            // Solo dispara si hay un enemigo adelante, en su carril
            const hayEnemigo = this.enemigos.some(e => e.fila === defensa.fila && e.x > defensa.x);
            if (!hayEnemigo) continue;

            const bala = this.textures.exists('pvz')
                ? this.add.image(defensa.x + 18, defensa.y, 'pvz', 'pea.png').setScale(1.3).setDepth(1)
                : this.add.circle(defensa.x + 18, defensa.y, 6, 0xffffff).setDepth(1);
            this.sonar('disparo');
            bala.fila = defensa.fila;
            this.balas.push(bala);
            defensa.espera = 1000;   // un disparo por segundo
        }
    }

    moverBalas(delta) {
        for (const bala of this.balas) {
            bala.x += 250 * delta / 1000;

            const enemigo = this.enemigos.find(e =>
                e.vida > 0 && e.fila === bala.fila && Math.abs(e.x - bala.x) < 18);

            if (enemigo) {
                bala.destroy();
                enemigo.vida--;
                this.sonar('golpe');
                if (enemigo.vida === 0) {
                    enemigo.destroy();
                    this.cambiarPeces(PECES_POR_ENEMIGO);
                }
            } else if (bala.x > MARGEN_X + ANCHO_TABLERO) {
                bala.destroy();
            }
        }

        // Quita de las listas lo que ya se destruyó
        this.balas = this.balas.filter(b => b.active);
        this.enemigos = this.enemigos.filter(e => e.active);
    }

    terminar(mensaje) {
        if (this.terminado) return;
        this.terminado = true;
        this.reloj.remove();
        this.pecesNaturales.remove();

        const gano = mensaje === MENSAJE_VICTORIA;
        if (gano) {
            const poema = desbloquearPoema();
            mensaje += poema
                ? `\n\nConseguiste un poema:\n"${poema.titulo}"\nToca para leerlo`
                : '\n\nYa tienes todos los poemas\nToca para verlos';
        }

        this.add.text(320, 180, mensaje,
            { fontSize: '22px', align: 'center', backgroundColor: '#000', resolution: ESCALA })
            .setOrigin(0.5).setDepth(6);

        // Espera un momento para que un toque perdido no salte el mensaje
        this.time.delayedCall(1000, () => this.input.once('pointerdown', () => {
            if (gano) window.location.href = 'poemario.html';
            else this.scene.restart();
        }));
    }
}

new Phaser.Game({
    type: Phaser.AUTO,
    width: 640 * ESCALA,
    height: 360 * ESCALA,
    backgroundColor: '#3b2f2f',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: Nivel
});