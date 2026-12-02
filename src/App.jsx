import { useCallback, useEffect, useState } from 'react';
import { api, faltaConfiguracion } from './api';
import Estadisticas from './components/Estadisticas';
import Juego from './components/Juego';
import Jugadores from './components/Jugadores';
import NuevaPartida from './components/NuevaPartida';
import { guardarPartida, guardarYo, leerPartidaGuardada } from './url';

export default function App() {
  const [jugadores, setJugadores] = useState([]);
  const [errorJugadores, setErrorJugadores] = useState('');
  const [partidaId, setPartidaId] = useState(leerPartidaGuardada);
  const [recarga, setRecarga] = useState(0);
  const refrescar = useCallback(() => setRecarga((n) => n + 1), []);

  useEffect(() => {
    if (faltaConfiguracion) return;
    let vigente = true;
    api
      .jugadores()
      .then((lista) => {
        if (!vigente) return;
        setJugadores(lista);
        setErrorJugadores('');
      })
      .catch((e) => {
        if (vigente) setErrorJugadores(e.message);
      });
    return () => {
      vigente = false;
    };
  }, [recarga]);

  useEffect(() => {
    guardarPartida(partidaId);
  }, [partidaId]);

  function elegirPartida(id) {
    guardarYo(null);
    setPartidaId(id);
  }

  if (faltaConfiguracion) {
    return (
      <main className="app">
        <p className="error">
          Falta configurar VITE_API_URL en el archivo .env del front.
          Después reinicia <code>npm run dev</code>.
        </p>
      </main>
    );
  }

  return (
    <main className="app">
      <header className="cabecera">
        <h1>Batalla Naval</h1>
        <p className="nota">Club de juegos de mesa</p>
      </header>

      <div className="rejilla">
        <div className="columna">
          <Jugadores jugadores={jugadores} errorCarga={errorJugadores} onCambio={refrescar} />
          <NuevaPartida
            jugadores={jugadores}
            recarga={recarga}
            partidaActual={partidaId}
            onElegir={elegirPartida}
            onCambio={refrescar}
          />
        </div>

        <div className="columna">
          {partidaId ? (
            <Juego
              key={partidaId}
              partidaId={partidaId}
              jugadores={jugadores}
              onTerminada={refrescar}
              onCerrar={() => setPartidaId(null)}
            />
          ) : (
            <section className="panel juego juego--vacio">
              <h2>Juego</h2>
              <p className="nota">Crea una partida o continúa una en curso.</p>
            </section>
          )}
          <Estadisticas jugadores={jugadores} recarga={recarga} />
        </div>
      </div>
    </main>
  );
}
