export default function PageTitle({ kicker, title, desc, actions }) {
  return (
    <div className="page-title page-title-row">
      <div>
        {kicker && <div className="section-kicker">{kicker}</div>}
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}
