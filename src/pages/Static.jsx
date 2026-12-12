import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronDown, MapPin, Phone, Mail, MessageCircle, Leaf } from 'lucide-react'
import api from '../services/api'
import { useApp } from '../context/AppContext'
import { Alert, Breadcrumbs, Button, EmptyState, Input, Seo, Textarea } from '../components/ui'
import { faqs } from '../data/seed'

const Wrap = ({ children, narrow }) => <div className={`container-x py-8 ${narrow ? 'max-w-3xl' : ''}`}>{children}</div>

export function About() {
  return (
    <>
      <Seo title="আমাদের সম্পর্কে" description="Barakah Global Mart — সাভারের গেন্ডা থেকে সারা বাংলাদেশে বাছাই করা হালাল ও খাঁটি খেজুর পৌঁছে দিই।" path="/about" />
      <Wrap narrow>
        <Breadcrumbs items={[{ label: 'হোম', to: '/' }, { label: 'আমাদের সম্পর্কে' }]} />
        <h1 className="mt-4 text-3xl font-bold md:text-4xl">Barakah Global Mart</h1>
        <p className="mt-2 text-lg text-ink-muted">Shop Halal, Live Blessed</p>
        <img src="/images/orchard.webp" alt="খেজুর বাগান" className="mt-8 aspect-[16/9] w-full rounded-[var(--radius-xl)] object-cover" loading="lazy" />
        <div className="prose-bn mt-8 text-[1.075rem] leading-[1.9]">
          <p>রমজানে ভালো খেজুর খুঁজতে গিয়ে আমরা নিজেরাই বারবার ঠকেছি — পুরনো লট, ধুলামাখা প্যাকেট, নামের সাথে মিল নেই এমন খেজুর। Barakah Global Mart শুরু হয়েছে এই সমস্যা থেকেই।</p>
          <p>আমরা শুধু খেজুর নিয়ে কাজ করি। মদিনা, কাসিম, জর্ডান, ইরান, তিউনিসিয়া থেকে বিশ্বস্ত সরবরাহকারীর মাধ্যমে আমদানি করা খেজুর, আর বাংলাদেশের কৃষকের কাছ থেকে সরাসরি দেশি খেজুর। প্রতিটি লট সাভারের গেন্ডায় আমাদের প্যাকিং সেন্টারে হাতে বাছাই করে ফুড-গ্রেড প্যাকে সিল করা হয়।</p>
          <p>আমাদের নীতি সহজ: যে খেজুর নিজের পরিবারকে খাওয়াবো না, তা বিক্রি করবো না।</p>
        </div>
        <div className="mt-10 flex flex-wrap gap-3"><Button as={Link} to="/shop">খেজুর দেখুন</Button><Button as={Link} to="/contact" variant="secondary">যোগাযোগ করুন</Button></div>
      </Wrap>
    </>
  )
}

export function Contact() {
  const { settings } = useApp()
  const [f, setF] = useState({ name: '', phone: '', message: '' })
  const [state, setState] = useState({})
  const submit = async (e) => {
    e.preventDefault(); setState({ busy: true })
    try { await api.shop.contact(f); setState({ ok: true }); setF({ name: '', phone: '', message: '' }) } catch (ex) { setState({ err: ex.message }) }
  }
  const tel = settings.phone?.replace(/\s|-/g, '')
  return (
    <>
      <Seo title="যোগাযোগ" description={`অর্ডার, পাইকারি বা কর্পোরেট গিফটের জন্য কল করুন ${settings.phone}। ঠিকানা: গেন্ডা, সাভার, ঢাকা।`} path="/contact" />
      <Wrap>
        <Breadcrumbs items={[{ label: 'হোম', to: '/' }, { label: 'যোগাযোগ' }]} />
        <h1 className="mt-4 text-3xl font-bold md:text-4xl">যোগাযোগ</h1>
        <div className="mt-8 grid gap-10 lg:grid-cols-2">
          <div>
            <ul className="space-y-5 text-[1.05rem]">
              <li className="flex gap-4"><Phone className="mt-1 size-5 text-brand-700 dark:text-link" aria-hidden /><div><b className="block">ফোন</b><a href={`tel:${tel}`} className="inline-flex min-h-11 items-center text-link hover:underline">{settings.phone}</a><p className="text-sm text-ink-subtle">সকাল ৯টা – রাত ১০টা, প্রতিদিন</p></div></li>
              <li className="flex gap-4"><MessageCircle className="mt-1 size-5 text-brand-700 dark:text-link" aria-hidden /><div><b className="block">হোয়াটসঅ্যাপ</b><a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noopener noreferrer" className="text-link hover:underline">মেসেজ পাঠান</a></div></li>
              <li className="flex gap-4"><Mail className="mt-1 size-5 text-brand-700 dark:text-link" aria-hidden /><div><b className="block">ইমেইল</b><a href={`mailto:${settings.email}`} className="inline-flex min-h-11 items-center text-link hover:underline">{settings.email}</a></div></li>
              <li className="flex gap-4"><MapPin className="mt-1 size-5 text-brand-700 dark:text-link" aria-hidden /><div><b className="block">ঠিকানা</b>{settings.address}<br /><span className="text-ink-subtle">{settings.address_en}</span></div></li>
            </ul>
          </div>
          <form onSubmit={submit} className="space-y-4 rounded-[var(--radius-lg)] border border-line p-6">
            <h2 className="text-lg font-semibold">মেসেজ পাঠান</h2>
            {state.ok && <Alert type="success">ধন্যবাদ! আমরা শীঘ্রই যোগাযোগ করবো।</Alert>}
            {state.err && <Alert type="error">{state.err}</Alert>}
            <Input label="নাম" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
            <Input label="মোবাইল" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} required />
            <Textarea label="বার্তা" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} required placeholder="পাইকারি অর্ডার, কর্পোরেট গিফট বা অন্য কোনো প্রশ্ন" />
            <Button type="submit" loading={state.busy}>মেসেজ পাঠান</Button>
          </form>
        </div>
      </Wrap>
    </>
  )
}

export function FAQ() {
  return (
    <>
      <Seo title="সাধারণ প্রশ্ন ও উত্তর" description="খেজুরের মান, ডেলিভারি চার্জ, পেমেন্ট, রিটার্ন ও সংরক্ষণ নিয়ে সাধারণ প্রশ্নের উত্তর।" path="/faq" jsonLd={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }} />
      <Wrap narrow>
        <Breadcrumbs items={[{ label: 'হোম', to: '/' }, { label: 'সাধারণ প্রশ্ন' }]} />
        <h1 className="mt-4 text-3xl font-bold md:text-4xl">সাধারণ প্রশ্ন ও উত্তর</h1>
        <div className="mt-8 divide-y divide-line border-y border-line">
          {faqs.map((f, i) => (
            <details key={f.q} className="group" open={i === 0}>
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[1.05rem] font-semibold [&::-webkit-details-marker]:hidden">{f.q}<ChevronDown className="size-5 shrink-0 text-ink-subtle transition-transform group-open:rotate-180" aria-hidden /></summary>
              <p className="pb-5 text-ink-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </Wrap>
    </>
  )
}

const PAGES = {
  'delivery-policy': ['ডেলিভারি নীতি', [
    'ঢাকা সিটির ভেতরে ডেলিভারি চার্জ ৭০ টাকা, সময় ২৪–৪৮ ঘণ্টা।',
    'ঢাকা সিটির বাইরে ডেলিভারি চার্জ ১৩০ টাকা, সময় ২–৪ কার্যদিবস।',
    '৩,০০০ টাকা বা তার বেশি অর্ডারে সারা দেশে ডেলিভারি ফ্রি।',
    'অর্ডারের পর আমাদের প্রতিনিধি ফোন করে অর্ডার কনফার্ম করবেন। কনফার্মেশনের পরেই পণ্য পাঠানো হয়।',
    'রমজান ও ঈদের আগে অর্ডারের চাপে ডেলিভারিতে ১–২ দিন বেশি লাগতে পারে।',
  ]],
  'return-policy': ['রিটার্ন ও রিফান্ড নীতি', [
    'ডেলিভারির সময় ডেলিভারি ম্যানের সামনে প্যাকেট খুলে দেখে নিন।',
    'নষ্ট, ভুল জাতের বা কম ওজনের পণ্য হলে সাথে সাথে ফেরত দিন — কোনো চার্জ লাগবে না।',
    'পরে সমস্যা ধরা পড়লে ২৪ ঘণ্টার মধ্যে ছবিসহ হোয়াটসঅ্যাপ বা ফোনে জানান। যাচাই করে বদলে দেওয়া হবে বা টাকা ফেরত দেওয়া হবে।',
    'খাদ্যপণ্য হওয়ায় খোলা ও আংশিক খাওয়া প্যাকেট "পছন্দ হয়নি" কারণে ফেরত নেওয়া হয় না।',
    'বিকাশ/নগদে পরিশোধিত টাকা ৩–৫ কার্যদিবসের মধ্যে একই নম্বরে ফেরত দেওয়া হয়।',
  ]],
  'privacy-policy': ['প্রাইভেসি পলিসি', [
    'অর্ডার ডেলিভারির জন্য আমরা আপনার নাম, মোবাইল নম্বর, ঠিকানা ও (ঐচ্ছিক) ইমেইল সংগ্রহ করি।',
    'এই তথ্য শুধু অর্ডার প্রসেস, ডেলিভারি ও গ্রাহক সেবার জন্য ব্যবহার হয়। কোনো তৃতীয় পক্ষের কাছে বিক্রি করা হয় না।',
    'ডেলিভারির জন্য কুরিয়ার প্রতিষ্ঠানকে শুধু প্রয়োজনীয় তথ্য (নাম, ফোন, ঠিকানা) দেওয়া হয়।',
    'আমাদের সব ডেটা আমাদের নিজস্ব সার্ভারে সংরক্ষিত থাকে।',
    'আপনার অ্যাকাউন্ট ও তথ্য মুছে ফেলতে চাইলে আমাদের সাথে যোগাযোগ করুন।',
  ]],
  terms: ['শর্তাবলি', [
    'ওয়েবসাইটে দেখানো দাম বাংলাদেশি টাকায় এবং স্টক থাকা সাপেক্ষে।',
    'ভুল দাম বা স্টক তথ্যের কারণে কোনো অর্ডার আমরা বাতিল করতে পারি; সেক্ষেত্রে আগে পরিশোধিত টাকা সম্পূর্ণ ফেরত দেওয়া হবে।',
    'ফোনে কনফার্ম করা যায়নি এমন অর্ডার ৪৮ ঘণ্টা পর বাতিল হতে পারে।',
    'কুপন কোড একটি অর্ডারে একটিই ব্যবহার করা যাবে।',
  ]],
}

export function Page() {
  const { slug } = useParams()
  const page = PAGES[slug]
  if (!page) return <NotFound />
  return (
    <>
      <Seo title={page[0]} path={`/page/${slug}`} />
      <Wrap narrow>
        <Breadcrumbs items={[{ label: 'হোম', to: '/' }, { label: page[0] }]} />
        <h1 className="mt-4 text-3xl font-bold md:text-4xl">{page[0]}</h1>
        <ul className="mt-8 list-disc space-y-3 pl-5 text-[1.05rem] leading-[1.85]">{page[1].map((t) => <li key={t}>{t}</li>)}</ul>
        <p className="mt-10 text-sm text-ink-subtle">সর্বশেষ আপডেট: ডিসেম্বর ২০২৬</p>
      </Wrap>
    </>
  )
}

export function NotFound() {
  return (
    <div className="container-x py-16">
      <Seo title="পেজ পাওয়া যায়নি" noindex />
      <EmptyState icon={Leaf} title="এই পেজটি পাওয়া যায়নি" text="লিংকটি ভুল বা পুরনো হতে পারে। হোমপেজ থেকে আবার খুঁজে দেখুন।" action={<div className="flex gap-3"><Button as={Link} to="/">হোমপেজ</Button><Button as={Link} to="/shop" variant="secondary">সব খেজুর</Button></div>} />
    </div>
  )
}
