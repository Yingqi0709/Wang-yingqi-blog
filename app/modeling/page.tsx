import Navbar from '../../components/Navbar';
import { siteConfig } from '../../siteConfig';
import ShipViewer from './ShipViewer';
import styles from './modeling.module.css';

export const metadata = {
  title: 'Ying qi-01 · 建模 | ' + siteConfig.title,
  description: '旋转查看 Ying qi-01 星际巡洋舰，通过舰体扫描与编队态势屏了解舰体和护航编组。',
};

export default function ModelingPage() {
  return (
    <>
      <Navbar />
      <main className={styles.page} data-fleet-view>
        <header className={styles.identity}>
          <h1>Ying qi-01</h1>
          <p>CLASS: INTERSTELLAR CRUISER<br/>AFFILIATION: ENDFIELD INDUSTRIES</p>
        </header>
        <ShipViewer />
      </main>
    </>
  );
}
