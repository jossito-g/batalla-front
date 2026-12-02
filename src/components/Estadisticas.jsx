import { useEffect, useState } from 'react';
import { api } from '../api';
import MensajeError from './MensajeError';

export default function Estadisticas({ jugadores, recarga }) {
  const [filas, setFilas] = useState([]);
  const [error, setError] = useState('');
  const [manual, setManual] = useState(0);

  useEffect(() => {
    let vigente = true;

    async function cargar() {
      if (jugadores.length === 0) {
        setFilas([]);
        setError('');
        return;
      }
      const resultados = await Promise.allSettled(jugadores.map((j) => api.estadisticas(j.id)));
      if (!vigente) return;
      setFilas(resultados.filter((r) => r.status === 'fulfilled').map((r) => r.value));
      const fallo = resultados.find((r) => r.status === 'rejected');
      setError(fallo ? fallo.reason.message : '');
    }

    cargar();
    return () => {
      vigente = false;
    };
  }, [jugadores, recarga, manual]);

  return (
    <section className="panel">
      <div className="subtitulo">
        <h2>Estadísticas</h2>
        <button
          type="button"
          className="boton boton--claro boton--chico"
          onClick={() => setManual((n) => n + 1)}
        >
          Actualizar
        </button>
      </div>
      <MensajeError mensaje={error} />
      {filas.length === 0 ? (
        <p className="nota">Sin datos todavía.</p>
      ) : (
        <table className="tabla">
          <thead>
            <tr>
              <th>Jugador</th>
              <th>Jugadas</th>
              <th>Ganadas</th>
              <th>Perdidas</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.jugadorId}>
                <td>{f.nombre}</td>
                <td>{f.jugadas}</td>
                <td>{f.ganadas}</td>
                <td>{f.perdidas}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
