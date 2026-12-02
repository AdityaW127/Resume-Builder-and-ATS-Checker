/** type: 'error' | 'success' | 'info' | 'warning'. Renders nothing when there is no message. */
export default function Alert({ type = 'info', children }) {
  if (!children) return null;
  return <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>{children}</div>;
}
