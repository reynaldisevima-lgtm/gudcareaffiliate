import Link from 'next/link';

const icons = {
  search: <><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></>,
  activity: <path d="M3 12h4l3-6 4 12 3-6h4" />,
  people: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m1-15a3 3 0 0 1 0 6m2 2a5 5 0 0 1 3 5v2" /></>,
  package: <><path d="m12 3 9 5v8l-9 5-9-5V8l9-5Zm-9 5 9 5 9-5m-9 5v8M7.5 5.5l9 5" /></>,
  play: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m10 9 5 3-5 3z" /></>,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></>,
};

export function WorkspaceIcon({ name, size = 18 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}

export function SurfaceCard({ as: Tag = 'section', className = '', children, ...props }) {
  return <Tag {...props} className={`panel ${className}`.trim()}>{children}</Tag>;
}

export function SectionDivider({ title, description, children }) {
  return <section className="form-section stack"><div><h2>{title}</h2>{description && <p className="muted">{description}</p>}</div>{children}</section>;
}

export function CurrencyInput({ id, name = id, ...props }) {
  return <div className="currency-input"><span aria-hidden="true">Rp</span><input {...props} type="text" id={id} name={name} inputMode="numeric" /></div>;
}

export function StatusBadge({ tone = 'neutral', children }) {
  return <span className={`status-badge tone-${tone}`}><span aria-hidden="true" />{children}</span>;
}

export function SearchField({ name = 'q', label, placeholder, defaultValue }) {
  return <div className="toolbar-search"><WorkspaceIcon name="search" /><input type="search" name={name} aria-label={label} placeholder={placeholder} defaultValue={defaultValue} /></div>;
}

export function DataTableToolbar({ children, className = '', ...props }) {
  return <form method="get" role="search" {...props} className={`data-toolbar ${className}`.trim()}>{children}</form>;
}

export function FormWorkspace({ children, sidebar }) {
  return <div className="workspace-split"><div className="workspace-main">{children}</div><aside className="workspace-aside">{sidebar}</aside></div>;
}

export function FormFooter({ children, cancelHref }) {
  return <div className="form-footer">{cancelHref && <Link className="btn" href={cancelHref}>Batal</Link>}{children}</div>;
}
