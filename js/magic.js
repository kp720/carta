document.querySelectorAll('.magic').forEach(palabra => {
    palabra.innerHTML = `<span class="magic-text">${palabra.innerHTML}</span>`;

    for (let i = 0; i < 3; i++) {
        const estrella = document.createElement('span');
        estrella.className = 'magic-star';
        estrella.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 0 15 9 24 12 15 15 12 24 9 15 0 12 9 9Z"/></svg>';
        palabra.appendChild(estrella);

        const mover = () => {
            estrella.style.left = `${Math.random() * 100 - 10}%`;
            estrella.style.top = `${Math.random() * 100 - 30}%`;
            estrella.style.animation = 'none';
            estrella.offsetHeight;   // reinicia la animación
            estrella.style.animation = '';
        };

        setTimeout(() => { mover(); setInterval(mover, 1000); }, i * 333);
    }
});