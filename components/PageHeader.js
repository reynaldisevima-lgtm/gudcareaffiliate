import WorkspaceBreadcrumbs from '@/components/WorkspaceBreadcrumbs';

export default function PageHeader({ title, subtitle, metadata, children }) {
  return (
    <header className="page-head">
      <div className="page-head-main">
        <WorkspaceBreadcrumbs current={title} />
        <div className="page-title-line"><h1>{title}</h1>{metadata && <span className="page-metadata">{metadata}</span>}</div>
        {subtitle && <p className="page-description">{subtitle}</p>}
      </div>
      {children && <div className="row page-actions">{children}</div>}
    </header>
  );
}
