import { FileQuestion } from '~/components/icons/glyph';
import { Link } from 'react-router';

export function NotFound() {
  return (
    <div className="card empty">
      <FileQuestion size={36} />
      <h1 className="title">Page not found</h1>
      <p className="small muted">This page isn’t here. It may have moved, or the link has a typo.</p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link to="/workspace" className="btn btn-primary">
          Open Workspace
        </Link>
        <Link to="/" className="btn btn-ghost">
          Seznik website
        </Link>
      </div>
    </div>
  );
}
