export default function Card({
  children,
  className = "",
  hover = false,
  ...props
}) {
  return (
    <div
      className={`cs-glass rounded-2xl ${hover ? "cs-glass-hover" : ""} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
