const fs = require('fs');
const p = require('path');

const root = p.resolve(__dirname, '..');
const mods = p.join(root, 'node_modules');
const src = p.join(root, 'src');
const out = root; // write directly to project root for GitHub Pages
const es = require(p.join(mods, 'esbuild'));

async function main() {
  console.log('Fetching live products and HTML from http://localhost:3000 ...');
  const response = await fetch('http://localhost:3000/api/products');
  const { products } = await response.json();
  const html = await (await fetch('http://localhost:3000')).text();

  console.log('Bundling store.css ...');
  const cssDir = p.join(root, '.next/static/css');
  let css = fs.readdirSync(cssDir)
    .map(f => fs.readFileSync(p.join(cssDir, f), 'utf8'))
    .join('\n')
    .replaceAll('/_next/static/media/', 'media/')
    .replaceAll('../media/', 'media/')
    .replaceAll('/assets/', 'assets/');
  fs.writeFileSync(p.join(out, 'store.css'), css);

  console.log('Copying static assets (media) ...');
  fs.cpSync(p.join(root, '.next/static/media'), p.join(out, 'media'), { recursive: true });

  const entry = `import React from 'react';
import { createRoot } from 'react-dom/client';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { WoolBallHero } from '@/components/home/WoolBallHero';
import { ProductCatalogue } from '@/components/catalogue/ProductCatalogue';
import { ProductDetailView } from '@/components/product/ProductDetailView';
import { SearchModal } from '@/components/search/SearchModal';
import { CartDrawer } from '@/components/cart/CartDrawer';
import Cart from '@/app/cart/page';
import Wishlist from '@/app/wishlist/page';
import About from '@/app/about/page';
import Faq from '@/app/faq/page';
import Shipping from '@/app/shipping-policy/page';
import Returns from '@/app/returns-policy/page';
import Privacy from '@/app/privacy-policy/page';
import Terms from '@/app/terms/page';
import { usePathname, go } from 'next/navigation';

const products = ${JSON.stringify(products).replaceAll('/products/', 'products/')};

window.__PURL_PREVIEW_MODE__ = true;

const realFetch = window.fetch.bind(window);
window.fetch = (url, ...args) => {
  if (typeof url === 'string' && url.startsWith('/api/')) {
    const u = new URL(url, location.origin);
    if (u.pathname.startsWith('/api/checkout/') || u.pathname.startsWith('/api/payment/')) {
      return Promise.resolve(new Response(JSON.stringify({
        success: false,
        paymentsEnabled: false,
        mode: 'DISABLED',
        error: 'Checkout and payments are disabled in this public storefront preview.'
      }), { status: 503, headers: { 'Content-Type': 'application/json' } }));
    }
    const q = (u.searchParams.get('q') || '').toLowerCase();
    return Promise.resolve(Response.json({
      success: true,
      products: products.filter(p => p.title.toLowerCase().includes(q))
    }));
  }
  return realFetch(url, ...args);
};

const path = usePathname(), params = new URLSearchParams(location.search);
const pages = {
  '/about': About,
  '/faq': Faq,
  '/shipping-policy': Shipping,
  '/returns-policy': Returns,
  '/privacy-policy': Privacy,
  '/terms': Terms,
  '/cart': Cart,
  '/wishlist': Wishlist
};
const Page = pages[path];
const product = products.find(p => path === '/product/' + p.slug);
const listing = ['/', '/shop', '/collections', '/search'].includes(path);

function Body() {
  if (Page) return <Page />;
  if (product) return <ProductDetailView product={product} />;
  if (listing) return (
    <>
      {path === '/' ? <WoolBallHero /> : (
        <h1 className="text-center font-serif text-4xl py-10">
          {path === '/search' ? 'Search results' : params.get('filter') === 'new' ? 'New arrivals' : 'Handmade Crochet Creations'}
        </h1>
      )}
      <ProductCatalogue
        initialCategory={params.get('category') || 'all'}
        initialProducts={products.filter(p => (params.get('filter') !== 'new' || p.isNew) && (!params.get('q') || p.title.toLowerCase().includes(params.get('q').toLowerCase())))}
      />
    </>
  );
  return (
    <section className="max-w-xl mx-auto px-6 py-16 text-center">
      <h1 className="text-3xl font-serif">Storefront preview</h1>
      <p className="py-4">Checkout, payments, enquiries and order tracking are unavailable in this preview.</p>
      <a href={go('/shop')}>Browse the collection →</a>
    </section>
  );
}

createRoot(document.getElementById('root')).render(
  <>
    <Navbar />
    <main className="flex-1"><Body /></main>
    <Footer />
    <CartDrawer />
    <SearchModal />
  </>
);`;

  const shim = `import React from 'react';
export function go(url) {
  if (!url.startsWith('/')) return url;
  const u = new URL(url, location.origin);
  const q = new URLSearchParams(u.search);
  q.set('view', u.pathname);
  return './?' + q + u.hash;
}
export const usePathname = () => new URLSearchParams(location.search).get('view') || '/';
export const useRouter = () => ({
  push: u => location.assign(go(u)),
  replace: u => location.replace(go(u)),
  back: () => history.back()
});
export function Link({ href, children, prefetch, scroll, replace, ...props }) {
  if (href === '/admin') return null;
  return <a {...props} href={go(href)}>{children}</a>;
}
export function Image({ src, fill, priority, quality, unoptimized, placeholder, blurDataURL, style, ...props }) {
  return <img {...props} src={src.replace(/^\\//, '')} style={fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%', ...style } : style} />;
}`;

  console.log('Compiling store.js with esbuild ...');
  await es.build({
    tsconfigRaw: { compilerOptions: { jsx: 'react-jsx' } },
    stdin: { contents: entry, loader: 'tsx', resolveDir: root },
    outfile: p.join(out, 'store.js'),
    bundle: true,
    minify: true,
    jsx: 'automatic',
    nodePaths: [mods],
    define: { 'process.env': '{}', 'process.env.NODE_ENV': '"production"' },
    plugins: [{
      name: 'public-preview',
      setup(b) {
        b.onResolve({ filter: /^next\/(navigation|image|link)$/ }, args => ({ path: args.path, namespace: 'shim' }));
        b.onResolve({ filter: /^\./ }, args => {
          const file = p.resolve(args.resolveDir, args.path);
          return { path: [file + '.tsx', file + '.ts'].find(fs.existsSync) || require.resolve(file) };
        });
        b.onResolve({ filter: /^[a-z@]/ }, args => {
          if (args.path === 'three') return { path: p.join(mods, 'three/build/three.module.js') };
          if (args.path.startsWith('@/') || args.path.startsWith('next/')) return;
          return { path: require.resolve(args.path, { paths: [args.resolveDir || root, root] }) };
        });
        b.onLoad({ filter: /.*/, namespace: 'shim' }, args => ({
          contents: shim + (args.path === 'next/link' ? '\nexport default Link;' : args.path === 'next/image' ? '\nexport default Image;' : ''),
          loader: 'tsx',
          resolveDir: root
        }));
        b.onResolve({ filter: /^@\// }, args => {
          const file = p.join(src, args.path.slice(2));
          return { path: [file, file + '.tsx', file + '.ts'].find(fs.existsSync) };
        });
        b.onLoad({ filter: /\.(tsx|ts)$/ }, args => {
          if (!args.path.startsWith(src)) return;
          return { contents: fs.readFileSync(args.path, 'utf8').replace(/(["'`])\/(assets|models|products)\//g, '$1$2/'), loader: 'tsx' };
        });
      }
    }]
  });

  const cls = html.match(/<html[^>]*class="([^"]+)"/)?.[1] || '';
  fs.writeFileSync(p.join(out, 'index.html'), '<!doctype html><html lang="en" class="' + cls + '"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="./favicon.ico"><title>Purl &amp; Petal | Storefront preview</title><link rel="stylesheet" href="./store.css"><body class="bg-cream text-charcoal antialiased"><div id="root" class="flex min-h-screen flex-col"></div><script src="./store.js"></script></body></html>');
  fs.writeFileSync(p.join(out, '.nojekyll'), '');
  console.log('Successfully generated preview bundle for GitHub Pages with ' + products.length + ' products!');
}

main().catch(err => {
  console.error('Error bundling preview:', err);
  process.exit(1);
});
