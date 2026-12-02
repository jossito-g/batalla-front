const API = import.meta.env.VITE_API_URL;

export const faltaConfiguracion = !API;

async function pedir(url, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(url, {
      method,
      signal,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    const servidor = new URL(url).origin;
    throw new Error(`No se pudo conectar con ${servidor}. ¿Está encendido el servidor?`, {
      cause: error,
    });
  }

  const texto = await res.text();
  let datos;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    datos = texto;
  }

  if (!res.ok) {
    const mensaje = Array.isArray(datos?.message)
      ? datos.message.join('. ')
      : datos?.message ?? `Error ${res.status}`;
    const error = new Error(mensaje);
    error.status = res.status;
    throw error;
  }
  return datos;
}

function conJugador(ruta, jugadorId) {
  return jugadorId ? `${ruta}${ruta.includes('?') ? '&' : '?'}jugadorId=${jugadorId}` : ruta;
}

export const api = {
  jugadores: () => pedir(`${API}/jugador`),
  crearJugador: (nombre) => pedir(`${API}/jugador`, { method: 'POST', body: { nombre } }),
  borrarJugador: (id) => pedir(`${API}/jugador/${id}`, { method: 'DELETE' }),
  estadisticas: (id) => pedir(`${API}/jugador/${id}/estadisticas`),

  partidas: () => pedir(`${API}/partida`),
  crearPartida: (jugador1Id, jugador2Id) =>
    pedir(`${API}/partida`, { method: 'POST', body: { jugador1Id, jugador2Id } }),
  partida: (id, jugadorId, signal) =>
    pedir(conJugador(`${API}/partida/${id}`, jugadorId), { signal }),
  cambios: (id, version, jugadorId, signal) =>
    pedir(conJugador(`${API}/partida/${id}/cambios?version=${version}`, jugadorId), { signal }),

  colocarBarco: (barco) => pedir(`${API}/barco`, { method: 'POST', body: barco }),
  quitarBarco: (id) => pedir(`${API}/barco/${id}`, { method: 'DELETE' }),
  disparar: (partidaId, jugadorId, fila, columna) =>
    pedir(`${API}/disparo`, { method: 'POST', body: { partidaId, jugadorId, fila, columna } }),
};
