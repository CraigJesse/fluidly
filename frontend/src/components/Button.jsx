import { Link } from 'react-router-dom';

/* button components */

const css = `
  /* Base button shape and text */
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 10px 28px;
    border-radius: var(--radius-pill);
    font-family: var(--font-sub);
    font-weight: 600;
    font-size: 1rem;
    color: var(--color-white);
    transition: transform var(--transition), box-shadow var(--transition),
      background var(--transition);
  }

  /* Hover: lifts up slightly with a shadow */
  .btn:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-md);
  }

  /* Click: settles back down */
  .btn:active {
    transform: translateY(0);
    box-shadow: var(--shadow-sm);
  }

  /* Color variants */
  .btn-primary {
    background: var(--color-primary);
  }
  .btn-primary:hover {
    background: var(--color-primary-dark);
  }

  .btn-secondary {
    background: var(--color-blue);
  }
  .btn-secondary:hover {
    background: var(--color-blue-dark);
  }
`;

function Button({ children, to, variant = 'primary', onClick, type = 'button' }) {
  const className = `btn btn-${variant}`;

  // Link if a destination is given, otherwise a regular button
  const element = to ? (
    <Link to={to} className={className}>
      {children}
    </Link>
  ) : (
    <button type={type} className={className} onClick={onClick}>
      {children}
    </button>
  );

  return (
    <>
      {/* "href" is the unique id that lets React load this style only once */}
      <style href="fluidly-button" precedence="default">
        {css}
      </style>
      {element}
    </>
  );
}

export default Button;