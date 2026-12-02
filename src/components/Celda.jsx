const SIMBOLO = { agua: '•', tocado: '✕', hundido: '✕', barco: '' };
const NOMBRE = { agua: 'agua', tocado: 'tocado', hundido: 'hundido', barco: 'barco' };

export default function Celda({ valor, fila, columna, deshabilitada, onClick }) {
  const clases = ['celda'];
  if (valor) clases.push(`celda--${valor}`);

  return (
    <button
      type="button"
      className={clases.join(' ')}
      disabled={deshabilitada}
      onClick={onClick}
      aria-label={`Fila ${fila}, columna ${columna}${valor ? `: ${NOMBRE[valor]}` : ''}`}
    >
      {valor ? SIMBOLO[valor] : ''}
    </button>
  );
}
