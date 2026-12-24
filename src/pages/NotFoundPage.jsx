// src/pages/NotFoundPage.jsx

import { Link, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';

function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="wrap page">
      <div className="empty">
        <Logo variant="mark" />
        <h1>We can't find that page</h1>
        <p>The link may be old, or the address may have a typo.</p>
        <div className="empty__actions">
          <Link to="/products" className="btn">Shop everything</Link>
          <button onClick={() => navigate(-1)} className="btn btn--line">Go back</button>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
