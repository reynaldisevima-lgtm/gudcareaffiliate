import { fmtNum } from '@/lib/format';

export default function KolDealProductsList({ products }) {
  return (
    <ul className="kol-deal-products" role="list">
      {products.map(({ id, name, quantity }) => (
        <li key={id}><span>{name}</span><strong className="num">{fmtNum(quantity)} pcs</strong></li>
      ))}
    </ul>
  );
}
