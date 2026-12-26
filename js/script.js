/* Texto que se escribe al bajar */
window.addEventListener('load', () => {
    let turno = Promise.resolve();   // un párrafo a la vez

    const observador = new IntersectionObserver(entradas => {
        entradas.forEach(({ isIntersecting, target }) => {
            if (!isIntersecting) return;
            observador.unobserve(target);
            target.classList.add('section_p--visible');
            turno = turno.then(() => escribir(target));
        });
    }, { rootMargin: '0px 0px -100px 0px' });

    document.querySelectorAll('.section_p').forEach(p => {
        const recorrido = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        const nodos = [];
        while (recorrido.nextNode()) nodos.push(recorrido.currentNode);

        nodos.forEach(nodo => {
            nodo.replaceWith(...[...nodo.textContent].map(letra => {
                const span = document.createElement('span');
                span.className = 'letra';
                span.textContent = letra;
                span.style.visibility = 'hidden';
                return span;
            }));
        });
        observador.observe(p);
    });
});

async function escribir(parrafo) {
    for (const letra of parrafo.querySelectorAll('.letra')) {
        letra.style.visibility = 'visible';
        await new Promise(listo => setTimeout(listo, 35));
    }
}

/* Formulario */
const formSug = document.getElementById('form-sugerencias');
const resultado = document.getElementById('resultado');

formSug?.addEventListener('submit', async (e) => {
    e.preventDefault();
    resultado.textContent = 'Enviando...';
    try {
        const resp = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            body: new FormData(formSug)
        });
        const datos = await resp.json();
        if (datos.success) {
            resultado.textContent = '¡Gracias por tu sugerencia!';
            formSug.reset();
        } else {
            resultado.textContent = 'Error: ' + datos.message;
        }
    } catch (err) {
        resultado.textContent = 'No se pudo enviar. Intenta de nuevo.';
    }
});