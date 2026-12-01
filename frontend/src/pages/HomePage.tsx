import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'
import { useItems } from '../store'
import { USAGE_LABEL, type Item, type Slot } from '../types'
import { EASE, Reveal } from '../lib/motion'
import { Eyebrow, GarmentImage } from '../components/ui'
import OutfitFrame from '../components/OutfitFrame'

type Photo = { label: string; img: string; slot: Slot; to: string }

const ARRIVALS: Photo[] = [
  { label: 'SWEATER POLKADOT', img: '/demo/top-2.jpg', slot: 'top', to: '/mix?anchor=t2' },
  { label: 'BOMBER HITAM', img: '/demo/top-3.jpg', slot: 'top', to: '/mix?anchor=t3' },
  { label: 'KEMEJA PUTIH', img: '/demo/top-1.jpg', slot: 'top', to: '/mix?anchor=t1' },
  { label: 'JEANS BIRU', img: '/demo/bottom-1.jpg', slot: 'bottom', to: '/mix?anchor=b1' },
  { label: 'SNEAKERS MERAH', img: '/demo/shoes-1.jpg', slot: 'shoes', to: '/mix?anchor=s1' },
]

const POPULAR: Photo[] = [
  { label: 'TOPS & SHIRTS', img: '/demo/top-1.jpg', slot: 'top', to: '/closet?slot=top' },
  { label: 'TROUSERS', img: '/demo/bottom-2.jpg', slot: 'bottom', to: '/closet?slot=bottom' },
  { label: 'DENIM', img: '/demo/bottom-1.jpg', slot: 'bottom', to: '/closet?slot=bottom' },
  { label: 'HEELS', img: '/demo/shoes-3.jpg', slot: 'shoes', to: '/closet?slot=shoes' },
  { label: 'BAGS', img: '/demo/accessory-1.jpg', slot: 'accessory', to: '/closet?slot=accessory' },
]

const CATEGORY_LINKS: { label: string; slot: Slot | null; to: string }[] = [
  { label: 'ATASAN', slot: 'top', to: '/closet?slot=top' },
  { label: 'BAWAHAN', slot: 'bottom', to: '/closet?slot=bottom' },
  { label: 'SEPATU', slot: 'shoes', to: '/closet?slot=shoes' },
  { label: 'AKSESORIS', slot: 'accessory', to: '/closet?slot=accessory' },
  { label: 'SEMUA KOLEKSI', slot: null, to: '/closet' },
]

const LOOKBOOK: { img: string; alt: string; position: string; className: string; imgClassName?: string }[] = [
  { img: '/demo/lookbook1.jpg', alt: 'Lookbook editorial 01', position: 'center 25%', className: 'z-10 -rotate-[8deg] translate-y-12 md:translate-y-16' },
  { img: '/demo/lookbook2.jpg', alt: 'Lookbook editorial 02', position: 'center 35%', className: 'z-20 -ml-5 sm:-ml-7 md:-ml-9 -rotate-[4deg] translate-y-4 md:translate-y-5' },
  { img: '/demo/lookbook3.jpg', alt: 'Lookbook editorial 03', position: 'center', className: 'z-30 -ml-5 sm:-ml-7 md:-ml-9 rotate-0 -translate-y-3 md:-translate-y-4' },
  { img: '/demo/lookbook4.jpg', alt: 'Lookbook editorial 04', position: 'center 70%', className: 'z-20 -ml-5 sm:-ml-7 md:-ml-9 rotate-[4deg] translate-y-4 md:translate-y-5' },
  { img: '/demo/lookbook5.jpg', alt: 'Lookbook editorial 05', position: 'center 20%', className: 'z-10 -ml-5 sm:-ml-7 md:-ml-9 rotate-[8deg] translate-y-12 md:translate-y-16', imgClassName: 'scale-[1.08] origin-[50%_18%]' },
]

const MODULES = [
  { title: 'AUTO-TAGGING EFFICIENTNETB0', img: '/demo/top-2.jpg', slot: 'top' as Slot, to: '/upload' },
  { title: 'MIX & MATCH PAIRWISE MLP', img: '/demo/shoes-3.jpg', slot: 'shoes' as Slot, to: '/mix' },
  { title: 'LEMARI DIGITAL', img: '/demo/bottom-1.jpg', slot: 'bottom' as Slot, to: '/closet' },
]

const FOOTER = [
  { title: 'NAVIGASI', links: [{ label: 'BERANDA', to: '/' }, { label: 'LEMARI', to: '/closet' }, { label: 'TAMBAH +', to: '/upload' }, { label: 'MIX & MATCH', to: '/mix' }] },
  { title: 'KATEGORI', links: [{ label: 'ATASAN', to: '/closet?slot=top' }, { label: 'BAWAHAN', to: '/closet?slot=bottom' }, { label: 'SEPATU', to: '/closet?slot=shoes' }, { label: 'AKSESORIS', to: '/closet?slot=accessory' }] },
  { title: 'ARSITEKTUR', links: [{ label: 'EFFICIENTNETB0', to: '/upload' }, { label: 'PAIRWISE MLP', to: '/mix' }, { label: 'EMBEDDING 256', to: '/mix' }] },
  { title: 'DATASET', links: [{ label: 'FASHION PRODUCT', to: '/closet' }, { label: 'POLYVORE', to: '/mix' }, { label: 'TENTANG', to: '/' }] },
]

function Section({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`mx-auto max-w-[1440px] px-4 py-16 sm:px-6 sm:py-24 lg:px-10 ${className}`}>
      {children}
    </section>
  )
}

function HeroImage({ src, alt, className = '', imgClassName = '' }: { src: string; alt: string; className?: string; imgClassName?: string }) {
  return (
    <div className={`overflow-hidden bg-studio ${className}`}>
      <img src={src} alt={alt} className={`h-full w-full object-cover ${imgClassName}`} />
    </div>
  )
}

function HeroCopy({ size = 'lg' }: { size?: 'lg' | 'sm' }) {
  return (
    <>
      <p className={`font-slab uppercase leading-none ${size === 'lg' ? 'text-base sm:text-lg xl:text-xl' : 'text-base'}`}>
        Explore your true style
      </p>
      <p className={`font-mono uppercase tracking-[0.14em] text-coal/60 ${size === 'lg' ? 'text-[8px] sm:text-[9px]' : 'text-[8px]'}`}>
        Dress like yourself
      </p>
    </>
  )
}

function PhotoCard({ img, label, slot, to, accent = false, hoverColour = false }: Photo & { accent?: boolean; hoverColour?: boolean }) {
  return (
    <Link
      to={to}
      className={`group block ${accent ? 'transition-transform duration-300 hover:-translate-y-2.5' : ''}`}
    >
      <GarmentImage
        src={img}
        alt={label}
        slot={slot}
        colourOnHover={accent || hoverColour}
        className={`aspect-square w-full transition-transform duration-300 ${accent ? '' : 'group-hover:scale-105'}`}
      />
      <p
        className={`mt-3 flex items-center gap-1 uppercase tracking-[0.16em] transition-colors ${
          accent
            ? 'justify-center text-center text-xs text-bone/80 group-hover:text-[#C9A24B]'
            : 'text-[11px] text-bone/80 group-hover:text-[#C9A24B]'
        }`}
      >
        {label} <span aria-hidden>↗</span>
      </p>
    </Link>
  )
}

function LatestItemCard({ item }: { item: Item }) {
  const to = item.slot === 'accessory' ? '/closet?slot=accessory' : `/mix?anchor=${item.id}`
  return (
    <Link to={to} className="group block">
      <GarmentImage
        src={item.image_url}
        alt={item.name}
        slot={item.slot}
        colour
        bare
        className="aspect-square w-full transition-transform duration-300 group-hover:scale-105"
      />
      <p className="mt-3 flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] text-bone/80 transition-colors group-hover:text-[#C9A24B]">
        {item.name} <span aria-hidden>↗</span>
      </p>
    </Link>
  )
}

export default function HomePage() {
  const [model, setModel] = useState(0)
  const { items, outfits } = useItems()
  const byId = new Map(items.map((item) => [item.id, item]))
  const latestItems = items.slice(0, 5)
  const latestPlaceholders = ARRIVALS.slice(0, Math.max(0, 5 - latestItems.length))

  const savedCards = outfits
    .map((outfit) => ({
      outfit,
      items: outfit.item_ids
        .map((id) => byId.get(id))
        .filter((item): item is Item => Boolean(item)),
    }))
    .filter((card) => card.items.length >= 3)
    .sort((a, b) => b.outfit.created_at - a.outfit.created_at)
    .slice(0, 5)
  const popularPlaceholders = POPULAR.slice(0, Math.max(0, 5 - savedCards.length))

  const categories = CATEGORY_LINKS.map((category) => ({
    ...category,
    count: category.slot ? items.filter((item) => item.slot === category.slot).length : items.length,
  }))

  return (
    <div>
      <div className="mx-auto w-full max-w-[1440px] px-6 pb-20 pt-8 md:px-12">
        <div className="relative mx-auto w-[84%] max-w-[1200px]">
          <Reveal>
            <HeroImage
              src="/demo/mainmenu-1.jpg"
              alt="Koleksi editorial NeurFit"
              className="aspect-[12/5] min-h-[340px] max-h-[490px] w-full bg-[#262624]"
              imgClassName="object-center grayscale contrast-[1.1]"
            />
          </Reveal>

          <Reveal
            delay={0.1}
            className="absolute left-[-6.5%] top-[18%] z-20 hidden aspect-square w-[21%] min-w-[140px] max-w-[235px] overflow-hidden bg-[#232321] shadow-[0_20px_50px_rgba(0,0,0,0.75)] sm:block"
          >
            <img src="/demo/mainmenu-2.jpg" alt="Sepatu monokrom" className="h-full w-full object-cover grayscale contrast-[1.1]" />
          </Reveal>

          <Reveal
            delay={0.2}
            className="absolute right-[-5.5%] top-[-14%] z-20 hidden aspect-square w-[21%] min-w-[140px] max-w-[235px] overflow-hidden bg-[#141413] shadow-[0_20px_50px_rgba(0,0,0,0.75)] sm:block"
          >
            <img src="/demo/mainmenu-3.jpg" alt="Sweatshirt gelap" className="h-full w-full object-cover grayscale contrast-[1.1]" />
          </Reveal>

          <Reveal
            delay={0.3}
            className="relative z-30 mt-3 grid w-full grid-cols-2 xl:absolute xl:-bottom-[16%] xl:left-[41%] xl:mt-0 xl:w-[35%]"
          >
            <div className="flex aspect-square flex-col justify-between bg-bone/95 p-4 text-coal sm:p-5">
              <HeroCopy />
            </div>
            <HeroImage src="/demo/mainmenu-4.jpg" alt="Aksesoris" className="aspect-square w-full" />
          </Reveal>
        </div>
      </div>

      <div className="px-4 pb-6 sm:px-6 sm:pb-10 lg:px-10">
        <Reveal>
          <h1
            className="text-center font-slab uppercase leading-[0.88] tracking-[-0.02em] text-bone"
            style={{ fontSize: 'clamp(3.3rem, 13.8vw, 13.5rem)' }}
          >
            NEURFIT
          </h1>
        </Reveal>
      </div>

      <Section>
        <Reveal>
          <Eyebrow className="text-center">ITEM TERBARU</Eyebrow>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {latestItems.map((item, index) => (
            <Reveal key={item.id} delay={index * 0.05}>
              <LatestItemCard item={item} />
            </Reveal>
          ))}
          {latestPlaceholders.map((photo, index) => (
            <Reveal key={`placeholder-${photo.label}`} delay={(latestItems.length + index) * 0.05}>
              <PhotoCard {...photo} accent />
            </Reveal>
          ))}
        </div>
      </Section>

      <Section>
        <div className="text-center">
          <Reveal>
            <Eyebrow>TEKNOLOGI INTI</Eyebrow>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="mt-3 font-slab uppercase text-3xl sm:text-5xl lg:text-[52px]">EFFICIENTNETB0 × PAIRWISE MLP</h2>
          </Reveal>
        </div>

        <Reveal delay={0.15} className="mx-auto mt-10 w-full max-w-[1100px]">
          <div className="relative aspect-[16/9] overflow-hidden rounded-[24px] border border-bone/15 bg-studio">
            <AnimatePresence initial={false}>
              <motion.div
                key={model}
                className="absolute inset-0"
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.4, ease: EASE }}
              >
                <GarmentImage
                  src={model === 0 ? '/demo/top-2.jpg' : '/demo/shoes-3.jpg'}
                  alt="Teknologi inti"
                  slot={model === 0 ? 'top' : 'shoes'}
                  className="h-full w-full"
                />
                <div
                  className="absolute inset-0"
                  style={{ background: 'linear-gradient(to top, rgba(24,24,23,0.95), rgba(24,24,23,0.2) 55%, transparent)' }}
                />
                <div className="absolute inset-x-0 bottom-0 p-5 pr-20 sm:p-8 sm:pr-24">
                  <div className="max-w-lg">
                    <p className="eyebrow text-bone/60">{model === 0 ? 'MODEL 01' : 'MODEL 02'}</p>
                    <h3 className="mt-2 font-slab uppercase text-2xl sm:text-4xl">
                      {model === 0 ? 'EfficientNetB0 Tagger' : 'Pairwise MLP Scorer'}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-bone/70 sm:text-sm">
                      {model === 0
                        ? 'Auto-tagging jenis, warna, dan acara dari satu forward pass; embedding 256 dimensi.'
                        : 'Menilai kecocokan outfit dari enam pasangan slot, cosine, dan fitur 309 dimensi.'}
                    </p>
                    <Link
                      to={model === 0 ? '/upload' : '/mix'}
                      className="mt-4 inline-flex items-center gap-1 rounded-full bg-bone px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-coal"
                    >
                      {model === 0 ? 'UJI AUTO-TAGGING' : 'BUKA MIX & MATCH'} <span aria-hidden>↗</span>
                    </Link>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
            <button
              type="button"
              aria-label="Ganti model"
              onClick={() => setModel((value) => (value === 0 ? 1 : 0))}
              className="glass-pill absolute bottom-5 right-5 z-10 grid h-11 w-11 place-items-center text-bone sm:bottom-8 sm:right-8"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </Reveal>
      </Section>

      <Section>
        <Reveal>
          <Eyebrow className="text-center">KATEGORI LEMARI</Eyebrow>
        </Reveal>
        <div className="mt-10 divide-y divide-bone/15 border-y border-bone/15">
          {categories.map((category, index) => (
            <Reveal key={category.label} delay={index * 0.05}>
              <Link to={category.to} className="group relative flex items-center justify-center px-4 py-5 sm:py-7">
                <span
                  className="font-slab uppercase leading-none transition-transform duration-150 ease-out group-hover:scale-105"
                  style={{ fontSize: 'clamp(1.6rem, 5vw, 3.4rem)' }}
                >
                  {category.label}
                </span>
                <span className="pointer-events-none absolute left-1/2 top-2 z-10 -translate-x-1/2 -translate-y-full scale-90 whitespace-nowrap rounded-full border border-[#C9A24B]/40 bg-coal px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#C9A24B] opacity-0 shadow-[0_10px_30px_rgba(0,0,0,0.55)] transition-all duration-150 ease-out group-hover:scale-100 group-hover:opacity-100">
                  {String(category.count).padStart(2, '0')} ITEM
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section>
        <Reveal>
          <Eyebrow className="text-center">LOOKBOOK OUTFIT ’26</Eyebrow>
        </Reveal>
        <div id="lookbook" className="relative mx-auto flex max-w-[960px] items-center justify-center px-4 pb-20 pt-6">
          {LOOKBOOK.map((look, index) => (
            <div
              key={`${look.img}-${index}`}
              className={`group relative w-[150px] shrink-0 overflow-hidden bg-[#232321] shadow-[0_24px_60px_rgba(0,0,0,0.88)] transition-transform duration-300 ease-out hover:rotate-0 hover:scale-105 sm:w-[195px] md:w-[225px] aspect-[3/4] ${look.className}`}
            >
              <img
                src={look.img}
                alt={look.alt}
                loading="lazy"
                className={`h-full w-full object-cover object-center ${look.imgClassName ?? ''}`}
                style={{ objectPosition: look.position }}
              />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[#E5B96C] opacity-0 mix-blend-color transition-opacity duration-300 ease-out group-hover:opacity-100"
              />
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <Reveal>
          <Eyebrow className="text-center">MODUL SISTEM</Eyebrow>
        </Reveal>
        <div className="mt-10 space-y-8">
          {MODULES.map((module, index) => {
            const imageRight = index % 2 === 1
            return (
              <Reveal key={module.title} x={imageRight ? 80 : -80} y={0}>
                <div className={`group flex flex-col items-center gap-4 sm:flex-row ${imageRight ? 'sm:flex-row-reverse' : ''}`}>
                  <GarmentImage
                    src={module.img}
                    alt={module.title}
                    slot={module.slot}
                    colourOnHover
                    className="h-24 w-full border border-bone/15 sm:h-28 sm:w-80 md:w-96"
                  />
                  <Link to={module.to} className="group flex flex-1 items-center justify-center gap-2 py-2">
                    <span
                      className="font-slab uppercase leading-none transition-colors group-hover:text-[#C9A24B]"
                      style={{ fontSize: 'clamp(1.4rem, 4.4vw, 3rem)' }}
                    >
                      {module.title}
                    </span>
                    <span aria-hidden className="text-xl text-muted">
                      ↗
                    </span>
                  </Link>
                </div>
              </Reveal>
            )
          })}
        </div>
      </Section>

      <Section>
        <Reveal>
          <Eyebrow className="text-center">KOMBINASI POPULER</Eyebrow>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
          {savedCards.map(({ outfit, items: savedItems }, index) => (
            <Reveal key={outfit.id} delay={index * 0.05}>
              <div className="card-sharp overflow-hidden">
                <OutfitFrame items={savedItems} usage={outfit.usage} compact />
                <div className="flex items-center justify-between gap-2 border-t border-bone/15 px-3 py-2">
                  <span className="truncate text-[9px] uppercase tracking-[0.14em] text-muted">
                    {outfit.usage === 'all' ? 'SEMUA ACARA' : USAGE_LABEL[outfit.usage].toUpperCase()}
                  </span>
                  <span className="shrink-0 text-[9px] uppercase tracking-[0.14em] text-sage">TERSIMPAN</span>
                </div>
              </div>
            </Reveal>
          ))}
          {popularPlaceholders.map((photo, index) => (
            <Reveal key={`popular-placeholder-${photo.label}`} delay={(savedCards.length + index) * 0.05}>
              <PhotoCard {...photo} hoverColour />
            </Reveal>
          ))}
        </div>
      </Section>

      <Section>
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <Reveal className="lg:col-span-5">
            <img
              src="/demo/logo.png"
              alt="Logo NeurFit"
              className="aspect-[16/10] w-full object-contain p-8"
            />
          </Reveal>
          <Reveal delay={0.15} className="lg:col-span-7">
            <Eyebrow>ABOUT US</Eyebrow>
            <p className="mt-4 text-sm leading-[1.9] text-bone/75 sm:text-base">
              NeurFit adalah lemari digital yang memahami isi pakaianmu. <span className="text-bone">EfficientNetB0</span>{' '}
              membaca foto dan menebak jenis, warna, serta acara; <span className="text-bone">Pairwise MLP</span>{' '}
              menilai kecocokan antar potongan dari embedding dan fitur slot. Semua berjalan di aplikasi NeurFit —
              fotomu tidak dikirim ke layanan pihak ketiga.
            </p>
          </Reveal>
        </div>
      </Section>

      <Section className="pb-0">
        <Reveal>
          <h2
            className="text-center font-slab uppercase leading-[0.88] tracking-[-0.02em] text-bone"
            style={{ fontSize: 'clamp(3.3rem, 13.8vw, 13.5rem)' }}
          >
            NEURFIT
          </h2>
        </Reveal>
        <div className="mt-12 grid grid-cols-2 gap-8 border-t border-bone/15 pt-10 sm:grid-cols-4">
          {FOOTER.map((column) => (
            <div key={column.title}>
              <p className="eyebrow text-bone/50">{column.title}</p>
              <ul className="mt-4 space-y-2">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-[11px] uppercase tracking-[0.16em] text-bone/70 hover:text-[#C9A24B]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>
    </div>
  )
}
