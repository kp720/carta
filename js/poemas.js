// Escribe aquí tus poemas, en el orden en que se desbloquean (uno por victoria)
const POEMAS = [
        { titulo: 'Ambar', texto: `Un brillo a dominado tu ser,
        uno que siempre resplandece tus ojos
        como las hermosas de las joyas,
        uno que siempre se aglomera en tu cabello
        como suaves y delicados hilos dorados,
        uno que revitaliza tu piel
        como la más fina y suave superficie,
        un brillo a dominado tu ser,
        un color ambar que representa tu dividad.` },

    { titulo: 'Lucha', texto: `El amor no se conquista afuera,
        si no luchando contra uno mismo,
        he cambiado mi odio por tu felicidad,
        he respirado libre de preocupación,
        he liberado mi alma con tu calidez,
        he sanado mi corazón con tu amor.
        
        Contigo, he aceptado el mundo,
        contigo, he aprendido a vivir.` },

    { titulo: 'Esperanza', 
        texto: `Si, cada noche te admiro, te quiero, te deseo
        y te esperaré toda una vida con el mismo amor y pasión.

        No dudes; pues, tu certeza puede ser total y segura,
        ya que me alegro de ser yo,
        de ser este intrumento increiblemente sensible.` 
    },
];

const CLAVE = 'poemasGanados';

function poemasGanados() {
    try { return Number(localStorage.getItem(CLAVE)) || 0; }
    catch (e) { return 0; }
}

// Devuelve el poema nuevo, o null si ya los tiene todos
function desbloquearPoema() {
    const ganados = poemasGanados();
    if (ganados >= POEMAS.length) return null;
    try { localStorage.setItem(CLAVE, ganados + 1); } catch (e) {}
    return POEMAS[ganados];
}