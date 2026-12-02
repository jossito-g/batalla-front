import { useState } from 'react';
import { api } from '../api';
import MensajeError from './MensajeError';

export default function Jugadores({ jugadores, errorCarga, onCambio }) {
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [borrando, setBorrando] = useState(null);

  async function crear(e) {
    e.preventDefault();
    setEnviando(true);
    setError('');
    try {
      await api.crearJugador(nombre);
      setNombre('');
      onCambio();
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function borrar(jugador) {
    setBorrando(jugador.id);
    setError('');
    try {
      await api.borrarJugador(jugador.id);
      onCambio();
    } catch (err) {
      setError(err.message);
    } finally {
      setBorrando(null);
    }
  }

  return (
    <section className="panel">
      <h2>Jugadores</h2>
      <form className="fila" onSubmit={crear}>
        <input
          value={nombre}
          onChange={(e) => {
            setNombre(e.target.value);
            setError('');
          }}
          placeholder="Nombre del jugador"
          aria-label="Nombre del jugador"
        />
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? 'Creando…' : 'Crear'}
        </button>
      </form>
      <MensajeError mensaje={error || errorCarga} />

      {jugadores.length === 0 ? (
        <p className="nota">Todavía no hay jugadores.</p>
      ) : (
        <ul className="lista">
          {jugadores.map((j) => (
            <li key={j.id}>
              <span>
                <span className="id">#{j.id}</span> {j.nombre}
              </span>
              <button
                type="button"
                className="boton boton--peligro"
                disabled={borrando === j.id}
                onClick={() => borrar(j)}
              >
                {borrando === j.id ? 'Borrando…' : 'Borrar'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
