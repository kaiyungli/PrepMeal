import Link from 'next/link';

const GUIDES = [
  { href: '/30-minute-dinner-recipes', category: 'COOK', title: '放工後嘅快手菜', description: '由備料同煮法出發，揀適合今晚嘅晚餐。' },
  { href: '/hong-kong-market-shopping-guide', category: 'SHOP', title: '一週買餸點安排？', description: '分清耐放同鮮貨，買餸有個次序。' },
  { href: '/ingredient-pairing-guide', category: 'PLAN', title: '有材料，點配餸？', description: '由主要材料出發，搵合適嘅主菜同配菜。' },
  { href: '/hk-single-burner-cooking-order', category: 'KITCHEN', title: '細廚房點排煮食次序？', description: '單爐加電飯煲，蒸、煮、炒輪流上枱。' },
  { href: '/frozen-meat-and-fish-defrosting-guide', category: 'PREP', title: '急凍魚柳肉碎點解凍？', description: '由雪櫃解凍、抹乾到去腥，減少煮時出水。' },
  { href: '/steamed-dishes-temperature-and-timing-guide', category: 'STEAM', title: '港式蒸餸點控制火候？', description: '肉餅、水蛋同魚柳時間及防出水貼士。' },
];

export default function HomeGuides() {
  return (
    <section className="pm-wrap" aria-labelledby="home-guides">
      <div className="pm-guides">
        <h2 id="home-guides" className="pm-guide-title">由諗餸到買餸，都有啲小貼士。</h2>
        <div className="pm-guide-grid">{GUIDES.map(guide => <Link href={guide.href} key={guide.href} className="pm-guide"><span className="pm-category">{guide.category}</span><h3>{guide.title} <span aria-hidden="true">→</span></h3><p>{guide.description}</p></Link>)}</div>
      </div>
    </section>
  );
}
