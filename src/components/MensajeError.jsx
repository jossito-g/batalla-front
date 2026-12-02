export default function MensajeError({ mensaje }) {
  if (!mensaje) return null;
  return (
    <p className="error" role="alert">
      {mensaje}
    </p>
  );
}
