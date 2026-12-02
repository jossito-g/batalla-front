import { useEffect, useState } from 'react';
import { api } from '../api';
import MensajeError from './MensajeError';

const ESTADO = { colocando: 'colocando barcos', en_curso: 'en curso' };

export default function NuevaPartida({ jugadores, recarga, partidaActual, onElegir, onCambio }) {
  const [jugador1, setJugador1] = useState('');
  const [jugador2, setJugador2] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [activas, setActivas] = useState([]);
  const [errorLista, setErrorLista] = useState('');
  const [manual, setManual] = useState(0);

  useEffect(() => {
    let vigente = true;
    api
      .partidas()
      .then((lista) => {
        if (!vigente) return;
        setActivas(lista.filter((p) => p.estado !== 'terminada'));
        setErrorLista('');
      })
      .catch((err) => {
        if (vigente) setErrorLista(err.message);
      });
    return () => {
      vigente = false;
    };
  }, [recarga, manual]);

  async function empezar(e) {
    e.preventDefault();
    setEnviando(true);
    setError('');
    try {
      const partida = await api.crearPartida(Number(jugador1), Number(jugador2));
      setJugador1('');
      setJugador2('');
      onElegir(partida.id);
      onCambio();
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  const nombre = (id) => jugadores.find((j) => j.id === id)?.nombre ?? `Jugador ${id}`;

  return (
    <section className="panel">
      <h2>Nueva partida</h2>
      <form className="nueva" onSubmit={empezar}>
        <select value={jugador1} onChange={(e) => setJugador1(e.target.value)} aria-label="Jugador 1">
          <option value="">Jugador 1…</option>
          {jugadores.map((j) => (
            <option key={j.id} value={j.id}>
              {j.nombre}
            </option>
          ))}
        </select>
        <span className="vs__contra">vs</span>
        <select value={jugador2} onChange={(e) => setJugador2(e.target.value)} aria-label="Jugador 2">
          <option value="">Jugador 2…</option>
          {jugadores.map((j) => (
            <option key={j.id} value={j.id}>
              {j.nombre}
            </option>
          ))}
        </select>
        <button type="submit" className="boton" disabled={enviando || !jugador1 || !jugador2}>
          {enviando ? 'Creando…' : 'Empezar'}
        </button>
      </form>
      <MensajeError mensaje={error} />

      <div className="subtitulo">
        <h3>Sin terminar</h3>
        <button
          type="button"
          className="boton boton--claro boton--chico"
          onClick={() => setManual((n) => n + 1)}
        >
          Actualizar
        </button>
      </div>
      <MensajeError mensaje={errorLista} />
      {activas.length === 0 ? (
        <p className="nota">No hay partidas sin terminar.</p>
      ) : (
        <ul className="lista">
          {activas.map((p) => (
            <li key={p.id} className={p.id === partidaActual ? 'lista__actual' : ''}>
              <span>
                <span className="id">#{p.id}</span> {nombre(p.jugador1Id)} vs {nombre(p.jugador2Id)}{' '}
                <span className="nota">({ESTADO[p.estado]})</span>
              </span>
              <button
                type="button"
                className="boton boton--claro"
                disabled={p.id === partidaActual}
                onClick={() => onElegir(p.id)}
              >
                {p.id === partidaActual ? 'Abierta' : 'Continuar'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
