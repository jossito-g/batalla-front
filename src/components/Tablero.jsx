import Celda from './Celda';

export default function Tablero({ titulo, celdas, tamano, puedeClic, onClic, activo }) {
  const numeros = Array.from({ length: tamano }, (_, i) => i);

  return (
    <div className={`tablero-caja ${activo ? 'tablero-caja--activo' : ''}`}>
      <h3>{titulo}</h3>
      <div className="tablero" style={{ '--tamano': tamano }}>
        <span className="tablero__esquina" />
        {numeros.map((c) => (
          <span key={`c${c}`} className="tablero__etiqueta">
            {c}
          </span>
        ))}
        {numeros.map((fila) => (
          <div key={`f${fila}`} className="tablero__fila">
            <span className="tablero__etiqueta">{fila}</span>
            {numeros.map((columna) => {
              const valor = celdas[fila * tamano + columna];
              return (
                <Celda
                  key={columna}
                  valor={valor}
                  fila={fila}
                  columna={columna}
                  deshabilitada={!puedeClic(valor)}
                  onClick={() => onClic(fila, columna)}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
