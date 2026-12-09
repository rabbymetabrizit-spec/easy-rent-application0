import {useEffect, useState} from 'react';
import {motion} from 'motion/react';
import type {RentalFormConfig} from './types/rental';
import {bgNordicApartment} from './themes/themes';
import {decodeFormSnapshot} from './utils/address';
import {fetchDefaultPublicForm, fetchFormBySlug} from './utils/api';
import {AdminDashboard} from './components/AdminDashboard';
import {BrandPageLoader} from './components/AdminOverlays';
import {ClientRentalForm} from './components/ClientRentalForm';

const FALLBACK_FORM: RentalFormConfig = {
  id: 'form-wilmington-w3rd',
  slug: 'w-3rd-st-apt-c',
  workspaceId: 'main',
  fullAddress: '',
  shortAddress: 'W 3rd St, Wilmington, DE',
  listingLink: 'https://www.zillow.com/homedetails/1900-w-3rd-st-wilmington-de',
  subadminName: 'Elena Vance',
  rentPrice: '$1,450',
  beds: '2',
  baths: '2',
  rentalType: 'Apartment',
  propertyTitle: '2 Beds 2 Baths Apartment',
  themeId: 'nordic-daylight',
  backgroundImage: bgNordicApartment,
  isActive: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function parseRoute() {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const search = new URLSearchParams(window.location.search);
  const hash = window.location.hash;

  let isAdmin = false;
  let adminSlug = 'main';

  if (pathname.startsWith('/a/')) {
    const slugPart = decodeURIComponent(pathname.slice(3).split('/')[0] || '').trim().toLowerCase();
    if (slugPart) {
      isAdmin = true;
      adminSlug = slugPart;
    }
  } else if (pathname.startsWith('/jsdfjhwaf25jahsdf/')) {
    const slugPart = decodeURIComponent(
      pathname.slice('/jsdfjhwaf25jahsdf/'.length).split('/')[0] || '',
    )
      .trim()
      .toLowerCase();
    isAdmin = true;
    adminSlug = slugPart || 'main';
  } else if (
    pathname.endsWith('jsdfjhwaf25jahsdf') ||
    hash.includes('jsdfjhwaf25jahsdf')
  ) {
    isAdmin = true;
    adminSlug = 'main';
  }

  let formSlug: string | null = null;
  if (!isAdmin) {
    if (
      pathname.startsWith('/f/') ||
      pathname.startsWith('/r/') ||
      pathname.startsWith('/p/')
    ) {
      formSlug = decodeURIComponent(pathname.slice(3).split('/')[0] || '');
    } else if (search.get('f')) {
      formSlug = search.get('f');
    }
  }

  const snapshotParam = search.get('c');

  return {isAdmin, adminSlug, formSlug, snapshotParam};
}

export default function App() {
  const [route, setRoute] = useState(parseRoute);
  const [activeForm, setActiveForm] = useState<RentalFormConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundSlug, setNotFoundSlug] = useState<string | null>(null);

  useEffect(() => {
    const onPop = () => setRoute(parseRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (route.isAdmin) {
      document.title =
        route.adminSlug === 'main'
          ? 'Main Admin Dashboard — LeaseFlow Studio'
          : 'Workspace Admin — LeaseFlow Studio';
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setNotFoundSlug(null);

    async function loadForm() {
      const snapshot = route.snapshotParam
        ? decodeFormSnapshot(route.snapshotParam)
        : null;

      if (route.formSlug) {
        const fetched = await fetchFormBySlug(route.formSlug);
        if (cancelled) return;
        if (fetched) {
          setActiveForm(fetched);
          document.title = `${fetched.propertyTitle} — ${fetched.shortAddress}`;
        } else if (snapshot) {
          setActiveForm(snapshot);
          document.title = `${snapshot.propertyTitle} — ${snapshot.shortAddress}`;
        } else {
          setActiveForm(null);
          setNotFoundSlug(route.formSlug);
        }
        setLoading(false);
        return;
      }

      const first = (await fetchDefaultPublicForm()) ?? snapshot ?? FALLBACK_FORM;
      if (cancelled) return;
      setActiveForm({...first, fullAddress: ''});
      document.title = `${first.propertyTitle} — ${first.shortAddress}`;
      setLoading(false);
    }

    loadForm();
    return () => {
      cancelled = true;
    };
  }, [route]);

  if (route.isAdmin) {
    return <AdminDashboard workspaceSlug={route.adminSlug} />;
  }

  if (loading) {
    return (
      <BrandPageLoader
        label="Loading Property Listing"
        subtitle="Preparing your rental inquiry form..."
      />
    );
  }

  if (notFoundSlug || !activeForm) {
    return (
      <div className="min-h-screen bg-[#F4EFE6] flex items-center justify-center p-6">
        <motion.div
          initial={{opacity: 0, y: 16, scale: 0.96}}
          animate={{opacity: 1, y: 0, scale: 1}}
          transition={{duration: 0.45, ease: [0.22, 1, 0.36, 1]}}
          className="max-w-md w-full bg-[#FFFDF8] border border-[#E5DDD0] rounded-2xl p-8 text-center space-y-3 tactile-cream-card"
        >
          <h1 className="text-xl font-bold text-stone-900">
            Rental Form Not Found
          </h1>
          <p className="text-sm text-stone-600">
            This property inquiry link may have expired or been removed by the property coordinator.
          </p>
          <a
            href="/"
            className="inline-block mt-2 px-4 py-2.5 text-sm font-semibold text-white bg-stone-900 rounded-lg hover:bg-stone-800"
          >
            Return to Active Listing
          </a>
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div
      key={activeForm.id}
      initial={{opacity: 0, y: 12, scale: 0.992}}
      animate={{opacity: 1, y: 0, scale: 1}}
      transition={{duration: 0.5, ease: [0.22, 1, 0.36, 1]}}
    >
      <ClientRentalForm form={activeForm} />
    </motion.div>
  );
}
