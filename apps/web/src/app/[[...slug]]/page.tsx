import type { Metadata } from 'next';
import { ClientApp } from '../../app-shell/ClientApp';
import { listingMeta } from '../../domain/seo';

type Params = { slug?: string[] };

// Static prototype build: one page, everything else is client-side (hash routing).
export function generateStaticParams(): Params[] {
  return [{ slug: [] }];
}

// On Vercel, /listing/<id> and /tour/<id> get real titles, descriptions and preview images.
export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug = [] } = await params;
  if ((slug[0] === 'listing' || slug[0] === 'tour') && slug[1]) {
    const m = listingMeta(decodeURIComponent(slug[1]));
    if (m) return { title: m.title, description: m.description, openGraph: { title: m.title, description: m.description, images: m.image ? [m.image] : [] } };
  }
  return {};
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const { slug = [] } = await params;
  const m = (slug[0] === 'listing' || slug[0] === 'tour') && slug[1] ? listingMeta(decodeURIComponent(slug[1])) : null;
  return (
    <>
      {m && (
        <noscript>
          <h1>{m.title}</h1>
          <p>{m.description}</p>
        </noscript>
      )}
      <ClientApp />
    </>
  );
}
