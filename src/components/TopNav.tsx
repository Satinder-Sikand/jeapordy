import { NavLink } from 'react-router-dom';

const LINKS = [
  { to: '/setup', label: 'Setup' },
  { to: '/editor', label: 'Editor' },
  { to: '/play', label: 'Play (Projector)' },
  { to: '/host', label: 'Host (Phone)' },
  { to: '/review', label: 'Review' },
  { to: '/help', label: 'Help' },
];

export function TopNav() {
  return (
    <nav className="top-nav" aria-label="Primary navigation">
      <NavLink to="/setup" className="top-nav-brand">
        JEOPARDY!
      </NavLink>
      <div className="top-nav-links">
        {LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => `nav-pill${isActive ? ' active' : ''}`}
          >
            {link.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
