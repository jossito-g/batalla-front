const CLAVE = 'batalla.partidaId';

function enteroPositivo(valor) {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function leerPartidaGuardada() {
  const deUrl = enteroPositivo(new URLSearchParams(window.location.search).get('partida'));
  if (deUrl) return deUrl;
  try {
    return enteroPositivo(localStorage.getItem(CLAVE));
  } catch {
    return null;
  }
}

export function guardarPartida(id) {
  actualizarUrl({ partida: id, yo: id ? leerYo() : null });
  try {
    if (id) localStorage.setItem(CLAVE, String(id));
    else localStorage.removeItem(CLAVE);
  } catch {
    return;
  }
}

export function leerYo() {
  return enteroPositivo(new URLSearchParams(window.location.search).get('yo'));
}

export function guardarYo(jugadorId) {
  actualizarUrl({ yo: jugadorId });
}

export function enlaceComo(partidaId, jugadorId) {
  return `${window.location.origin}${window.location.pathname}?partida=${partidaId}&yo=${jugadorId}`;
}

function actualizarUrl(cambios) {
  const params = new URLSearchParams(window.location.search);
  for (const [clave, valor] of Object.entries(cambios)) {
    if (valor === null || valor === undefined) params.delete(clave);
    else params.set(clave, String(valor));
  }
  const query = params.toString();
  window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
}
