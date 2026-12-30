import { KeyPhoto } from '../components/Photo';
import { PHOTOS, type Photo, type PhotoKey } from '../data/media';

/** Photo credits (required by CC BY / CC BY-SA, and good practice for CC0). */
export function Credits() {
  const keys = Object.keys(PHOTOS) as PhotoKey[];
  return (
    <div className="container credits">
      <p className="eyebrow">Colophon</p>
      <h1 className="display-md">Photo credits</h1>
      <p className="muted credits__intro">
        Every image on Horae Collective is a real photograph from Wikimedia Commons, used under its open licence. The ateliers and products are fictional, so these photographs are editorial stand-ins, not pictures of the listed SKUs. Where a real brand’s name appeared on a dial, it has been blurred, and those adaptations are shared under the original licence.
      </p>
      <ul className="credits__grid">
        {keys.map((k) => {
          const p: Photo = PHOTOS[k];
          return (
            <li key={k} className="credits__item">
              <KeyPhoto photo={k} ratio="4 / 3" sizes="(max-width: 700px) 50vw, 240px" />
              <p className="credits__alt">{p.alt}</p>
              <p className="muted small">
                {p.credit.author || 'Unknown author'} ·{' '}
                <a href={p.credit.source} target="_blank" rel="noopener noreferrer">
                  {p.credit.license}, Wikimedia Commons
                </a>
                {p.edited && <> · {p.edited}</>}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
