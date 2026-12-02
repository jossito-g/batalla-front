import { useEffect, useState } from 'react';
import { api } from '../api';
import { enlaceComo, guardarYo, leerYo } from '../url';
import MensajeError from './MensajeError';
import Tablero from './Tablero';

const TEXTO_RESULTADO = { agua: 'Agua', tocado: '¡Tocado!', hundido: '¡Hundido!' };

function esperar(ms, signal) {
  return new Promise((resolve) => {
    const reloj = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(reloj);
        resolve();
      },
      { once: true },
    );
  });
}

export default function Juego({ partidaId, jugadores, onTerminada, onCerrar }) {
  const [partida, setPartida] = useState(null);
  const [yo, setYo] = useState(leerYo);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [enLinea, setEnLinea] = useState(true);
  const [tamano, setTamano] = useState(null);
  const [orientacion, setOrientacion] = useState('H');
  const [ultimo, setUltimo] = useState(null);

  function aplicar(nueva) {
    setPartida((actual) =>
      actual && actual.id === nueva.id && actual.vistaDe === nueva.vistaDe && actual.version > nueva.version
        ? actual
        : nueva,
    );
  }

  useEffect(() => {
    const control = new AbortController();
    const { signal } = control;

    async function escuchar() {
      let version = null;

      while (!signal.aborted && version === null) {
        try {
          const inicial = await api.partida(partidaId, yo, signal);
          if (yo === null || (yo !== inicial.jugador1Id && yo !== inicial.jugador2Id)) {
            guardarYo(inicial.jugador1Id);
            setYo(inicial.jugador1Id);
            return;
          }
          aplicar(inicial);
          version = inicial.version;
          setError('');
          setEnLinea(true);
          if (inicial.estado === 'terminada') return;
        } catch (e) {
          if (signal.aborted) return;
          setError(e.message);
          if (e.status === 404) return;
          if (e.status === 400) {
            guardarYo(null);
            setYo(null);
            return;
          }
          setEnLinea(false);
          await esperar(3000, signal);
        } finally {
          if (!signal.aborted) setCargando(false);
        }
      }

      while (!signal.aborted) {
        try {
          const { cambio, partida: nueva } = await api.cambios(partidaId, version, yo, signal);
          version = nueva.version;
          if (cambio) aplicar(nueva);
          setEnLinea(true);
          if (nueva.estado === 'terminada') return;
        } catch (e) {
          if (signal.aborted) return;
          if (e.status === 404) {
            setPartida(null);
            setError('Esta partida ya no existe (la borraron).');
            return;
          }
          setEnLinea(false);
          await esperar(3000, signal);
        }
      }
    }

    escuchar();
    return () => control.abort();
  }, [partidaId, yo]);

  const terminada = partida !== null && partida.estado === 'terminada';
  useEffect(() => {
    if (terminada) onTerminada();
  }, [terminada, onTerminada]);

  const nombre = (id) => jugadores.find((j) => j.id === id)?.nombre ?? `Jugador ${id}`;

  async function enviar(accion) {
    setEnviando(true);
    setError('');
    try {
      await accion();
    } catch (e) {
      setError(e.message);
      if (e.status === 409) {
        try {
          aplicar(await api.partida(partida.id, yo));
        } catch {
          return;
        }
      }
    } finally {
      setEnviando(false);
    }
  }

  function cambiarYo(valor) {
    const id = Number(valor);
    guardarYo(id);
    setUltimo(null);
    setTamano(null);
    setYo(id);
  }

  if (!partida || partida.vistaDe !== yo) {
    return (
      <section className="panel juego">
        <h2>Juego</h2>
        {cargando || !error ? <p className="nota">Cargando la partida {partidaId}…</p> : null}
        <MensajeError mensaje={error} />
        <button type="button" className="boton boton--claro" onClick={onCerrar}>
          Cerrar
        </button>
      </section>
    );
  }

  const rivalId = yo === partida.jugador1Id ? partida.jugador2Id : partida.jugador1Id;
  const mio = partida.jugadores.find((j) => j.jugadorId === yo);
  const delRival = partida.jugadores.find((j) => j.jugadorId === rivalId);
  const total = partida.flota.length;
  const pendientes = [...new Set(mio.barcosPendientes)];
  const tamanoElegido = pendientes.includes(tamano) ? tamano : (pendientes[0] ?? null);
  const colocando = partida.estado === 'colocando';
  const enCurso = partida.estado === 'en_curso';
  const miTurno = enCurso && partida.turnoJugadorId === yo;

  function colocar(fila, columna) {
    if (tamanoElegido === null) return;
    enviar(async () => {
      aplicar(
        await api.colocarBarco({
          partidaId: partida.id,
          jugadorId: yo,
          tamano: tamanoElegido,
          fila,
          columna,
          orientacion,
        }),
      );
    });
  }

  function quitar(barcoId) {
    enviar(async () => aplicar(await api.quitarBarco(barcoId)));
  }

  function disparar(fila, columna) {
    enviar(async () => {
      const r = await api.disparar(partida.id, yo, fila, columna);
      setUltimo(r.resultado);
      aplicar(r.partida);
    });
  }

  let estado;
  if (colocando) {
    estado =
      mio.barcosPendientes.length > 0
        ? 'Coloca tus barcos'
        : `Listo. Esperando a que ${nombre(rivalId)} coloque sus barcos (le faltan ${delRival.barcosPendientes.length})`;
  } else if (enCurso) {
    estado = miTurno ? `Tu turno: dispara a la flota de ${nombre(rivalId)}` : `Turno de ${nombre(rivalId)}…`;
  } else {
    estado = partida.ganadorId === yo ? `Ganaste, ${nombre(yo)}` : `Ganó ${nombre(partida.ganadorId)}`;
  }

  return (
    <section className="panel juego">
      <div className="juego__encabezado">
        <h2>Partida #{partida.id}</h2>
        <span className={`en-vivo ${enLinea ? '' : 'en-vivo--caido'}`}>
          {enLinea ? 'en vivo' : 'reconectando…'}
        </span>
      </div>
      <p className="vs">
        {nombre(partida.jugador1Id)} <span className="vs__contra">vs</span> {nombre(partida.jugador2Id)}
      </p>

      <p className={`resultado ${terminada ? 'resultado--final' : ''}`}>{estado}</p>

      {ultimo && enCurso ? (
        <p className={`ultimo ultimo--${ultimo}`}>Tu último disparo: {TEXTO_RESULTADO[ultimo]}</p>
      ) : null}

      {!colocando ? (
        <p className="nota">
          Hundidos: tuyos {mio.barcosHundidos}/{total} · de {nombre(rivalId)} {delRival.barcosHundidos}/{total}
        </p>
      ) : null}

      {colocando && mio.barcosPendientes.length > 0 ? (
        <div className="colocar">
          <span>Barco:</span>
          {pendientes.map((t) => (
            <button
              key={t}
              type="button"
              className={`boton boton--chico ${t === tamanoElegido ? '' : 'boton--claro'}`}
              onClick={() => setTamano(t)}
            >
              {t} casillas
            </button>
          ))}
          <button
            type="button"
            className="boton boton--claro boton--chico"
            onClick={() => setOrientacion((o) => (o === 'H' ? 'V' : 'H'))}
          >
            {orientacion === 'H' ? 'Horizontal →' : 'Vertical ↓'}
          </button>
          <span className="nota">Haz clic en la casilla donde empieza el barco.</span>
        </div>
      ) : null}

      <div className="tableros">
        <Tablero
          titulo="Tu flota"
          celdas={partida.miTablero}
          tamano={partida.tamanoTablero}
          activo={colocando && mio.barcosPendientes.length > 0}
          puedeClic={(valor) => colocando && !enviando && tamanoElegido !== null && valor === null}
          onClic={colocar}
        />
        {!colocando ? (
          <Tablero
            titulo={`Flota de ${nombre(rivalId)}`}
            celdas={partida.tableroRival}
            tamano={partida.tamanoTablero}
            activo={miTurno}
            puedeClic={(valor) => miTurno && !enviando && valor === null}
            onClic={disparar}
          />
        ) : null}
      </div>

      {colocando && partida.misBarcos.length > 0 ? (
        <ul className="lista">
          {partida.misBarcos.map((b) => (
            <li key={b.id}>
              <span>
                Barco de {b.tamano} en fila {b.fila}, columna {b.columna} ({b.orientacion === 'H' ? 'horizontal' : 'vertical'})
              </span>
              <button
                type="button"
                className="boton boton--peligro boton--chico"
                disabled={enviando}
                onClick={() => quitar(b.id)}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <MensajeError mensaje={error} />

      <div className="juego__opciones">
        <label>
          Juego como{' '}
          <select value={yo} onChange={(e) => cambiarYo(e.target.value)}>
            <option value={partida.jugador1Id}>{nombre(partida.jugador1Id)}</option>
            <option value={partida.jugador2Id}>{nombre(partida.jugador2Id)}</option>
          </select>
        </label>
        <button type="button" className="boton boton--claro" onClick={onCerrar}>
          Cerrar partida
        </button>
      </div>

      {!terminada ? (
        <p className="nota">
          {nombre(rivalId)} juega desde otro navegador con este enlace:{' '}
          <a href={enlaceComo(partida.id, rivalId)} target="_blank" rel="noreferrer">
            {enlaceComo(partida.id, rivalId)}
          </a>
        </p>
      ) : null}
    </section>
  );
}
