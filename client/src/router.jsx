import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, useParams, useSearchParams } from 'react-router-dom'
import Layout from './components/Layout'
import RouteError from './components/RouteError'
import { useAuth } from './store/auth'

import Home from './pages/Home'
import Shop from './pages/Shop'
import Product from './pages/Product'
import Cart from './pages/Cart'
import NotFound from './pages/NotFound'

// Speed (Core Web Vitals): only the main shopping pages above are in the first
// download. Every other page is fetched when it is opened, so the home page
// loads less JavaScript. Google sign-in (Clerk) only loads on sign-in pages.
function PageLoading() {
  return <div className="min-h-[50vh] grid place-items-center"><span className="w-9 h-9 rounded-full border-4 border-brand-100 border-t-brand-500 animate-spin" aria-label="Loading" /></div>
}
// After a new release, an old open tab may ask for a file that no longer exists:
// reload once to get the new version instead of showing an error.
const load = (fn) => () => fn().catch((e) => {
  try {
    if (!sessionStorage.getItem('av-chunk-reload')) { sessionStorage.setItem('av-chunk-reload', '1'); window.location.reload(); return new Promise(() => {}) }
  } catch { /* ignore */ }
  throw e
})
const page = (fn, pick = 'default') => {
  const C = lazy(load(() => fn().then((m) => ({ default: m[pick] }))))
  const Page = (props) => <Suspense fallback={<PageLoading />}><C {...props} /></Suspense>
  return Page
}
// Pages with "Continue with Google": load Clerk together with the page
const clerkPage = (fn, pick = 'default') => page(() => Promise.all([fn(), import('./components/WithClerk')]).then(([m, w]) => {
  const P = m[pick]; const W = w.default
  return { default: (props) => <W><P {...props} /></W> }
}))
try { sessionStorage.removeItem('av-chunk-reload') } catch { /* ignore */ }

const Wishlist = page(() => import('./pages/Wishlist'))
const Checkout = page(() => import('./pages/Checkout'))
const OrderSuccess = page(() => import('./pages/OrderSuccess'))
const Login = clerkPage(() => import('./pages/Login'))
const Register = clerkPage(() => import('./pages/Register'))
const Policy = page(() => import('./pages/Policy'))
const Licences = page(() => import('./pages/Licences'))
const DeliveryIndia = page(() => import('./pages/DeliveryIndia'))
const Request = page(() => import('./pages/Request'))
const FarmPage = page(() => import('./pages/FarmPage'))
// Farm and wholesale landing pages (content in data/farmPages.js)
const FARM_ROUTES = ['/farm-supplies', '/dairy-farm-supplies', '/poultry-farm-supplies', '/goat-farm-supplies', '/horse-care-supplies', '/wholesale-veterinary-medicines',
  // Keyword landing pages (data/seoPages.js): in the sitemap, not in the header or footer
  '/cattle-dewormer-online', '/liver-fluke-medicine-for-cattle', '/calcium-supplement-for-cows', '/milk-yield-supplements-for-cows',
  '/goat-dewormer-online', '/goat-medicine-online', '/poultry-medicine-online', '/poultry-vitamins-and-liver-tonic', '/venkys-poultry-feed-wholesale',
  '/tick-and-lice-control-for-livestock', '/veterinary-medicine-online-india', '/veterinary-medicine-distributor-maharashtra']
const AuthComplete = clerkPage(() => import('./pages/AuthComplete'))
const SsoCallback = clerkPage(() => import('./pages/AuthComplete'), 'SsoCallback')

const AccountLayout = page(() => import('./pages/account/AccountLayout'))
const MyOrders = page(() => import('./pages/account/MyOrders'))
const OrderDetail = page(() => import('./pages/account/OrderDetail'))
const Profile = page(() => import('./pages/account/Profile'))
const AccountNotifications = page(() => import('./pages/account/Notifications'))
const MyReviews = page(() => import('./pages/account/MyReviews'))
const MyRequests = page(() => import('./pages/account/MyRequests'))
const Referrals = page(() => import('./pages/account/Referrals'))

const AdminLayout = page(() => import('./pages/admin/AdminLayout'))
const AdminOverview = page(() => import('./pages/admin/Overview'))
const AdminOrders = page(() => import('./pages/admin/Orders'))
const AdminProducts = page(() => import('./pages/admin/Products'))
const AdminRequests = page(() => import('./pages/admin/Requests'))
const AdminBlockedIps = page(() => import('./pages/admin/BlockedIps'))
const AdminReviews = page(() => import('./pages/admin/Reviews'))
const AdminUsers = page(() => import('./pages/admin/Users'))
const AdminUserDetail = page(() => import('./pages/admin/UserDetail'))
const AdminTraffic = page(() => import('./pages/admin/Traffic'))
const AdminProfit = page(() => import('./pages/admin/Profit'))
const AdminBlog = page(() => import('./pages/admin/Blog'))
const AdminBlogPost = page(() => import('./pages/admin/BlogPost'))
const BlogList = page(() => import('./pages/blog/BlogList'))
const BlogPost = page(() => import('./pages/blog/BlogPost'))
const AuthorLayout = page(() => import('./pages/author/AuthorLayout'))
const AuthorHome = page(() => import('./pages/author/AuthorHome'))
const AuthorPost = page(() => import('./pages/author/AuthorPost'))
const AuthorLogin = page(() => import('./pages/author/AuthorLogin'))
const AdminLogin = page(() => import('./pages/admin/AdminLogin'))
const AdminSecurity = page(() => import('./pages/admin/Security'))

function Protected({ children, role, loginPath = '/login' }) {
  const user = useAuth((s) => s.user)
  const ready = useAuth((s) => s.ready)
  if (!ready) return (
    <div className="min-h-[60vh] grid place-items-center text-ink-500 text-sm">
      <span className="flex flex-col items-center gap-3"><span className="w-9 h-9 rounded-full border-4 border-brand-100 border-t-brand-500 animate-spin" />Loading your account…</span>
    </div>
  )
  if (!user) return <Navigate to={loginPath} replace />
  if (role && ![].concat(role).includes(user.role)) return <Navigate to={loginPath === '/login' ? '/' : loginPath} replace />
  return children
}

// Old query-string URLs → new SEO-friendly paths (Vercel also 308-redirects these)
function LegacyShop() {
  const [p] = useSearchParams()
  if (p.get('cat')) return <Navigate to={`/category/${p.get('cat')}`} replace />
  if (p.get('deal')) return <Navigate to="/offers" replace />
  if (p.get('q')) return <Navigate to={`/search?q=${encodeURIComponent(p.get('q'))}`} replace />
  return <Navigate to="/products" replace />
}
const POLICY_MAP = { about: 'about-us', contact: 'contact-us', shipping: 'shipping-policy', refund: 'refund-policy', privacy: 'privacy-policy', terms: 'terms-and-conditions' }
function LegacyPolicy() {
  const { slug } = useParams()
  return <Navigate to={`/${POLICY_MAP[slug] || ''}`} replace />
}

export const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/products', element: <Shop /> },
      { path: '/category/:cat', element: <Shop /> },
      { path: '/offers', element: <Shop /> },
      { path: '/search', element: <Shop /> },
      { path: '/shop', element: <LegacyShop /> },
      { path: '/product/:slug', element: <Product /> },
      { path: '/cart', element: <Cart /> },
      { path: '/wishlist', element: <Wishlist /> },
      { path: '/checkout', element: <Checkout /> },
      { path: '/order/:orderNo', element: <OrderSuccess /> },
      { path: '/login', element: <Login /> },
      { path: '/register', element: <Register /> },
      { path: '/sso-callback', element: <SsoCallback /> },
      { path: '/auth/complete', element: <AuthComplete /> },
      ...['about-us', 'contact-us', 'shipping-policy', 'refund-policy', 'privacy-policy', 'terms-and-conditions']
        .map((slug) => ({ path: `/${slug}`, element: <Policy slug={slug} /> })),
      { path: '/licences-and-registrations', element: <Licences /> },
      { path: '/delivery-across-india', element: <DeliveryIndia /> },
      { path: '/licences', element: <Navigate to="/licences-and-registrations" replace /> },
      { path: '/policy/:slug', element: <LegacyPolicy /> },
      { path: '/request', element: <Navigate to="/request-medicine" replace /> },
      { path: '/request-medicine', element: <Request /> },
      ...FARM_ROUTES.map((path) => ({ path, element: <FarmPage path={path} /> })),
      { path: '/wholesale', element: <Navigate to="/wholesale-veterinary-medicines" replace /> },
      { path: '/blog', element: <BlogList /> },
      { path: '/blog/category/:category', element: <BlogList /> },
      { path: '/blog/author/*', element: <Navigate to="/blog" replace /> },
      { path: '/blog/:slug', element: <BlogPost /> },
      {
        path: '/account',
        element: <Protected><AccountLayout /></Protected>,
        children: [
          { index: true, element: <MyOrders /> },
          { path: 'orders/:orderNo', element: <OrderDetail /> },
          { path: 'profile', element: <Profile /> },
          { path: 'notifications', element: <AccountNotifications /> },
          { path: 'reviews', element: <MyReviews /> },
          { path: 'requests', element: <MyRequests /> },
          { path: 'referrals', element: <Referrals /> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    path: '/admin',
    // Signed-out visitors go to the home page: the admin login is only at its private link
    element: <Protected role="admin" loginPath="/"><AdminLayout /></Protected>,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <AdminOverview /> },
      { path: 'orders', element: <AdminOrders /> },
      { path: 'products', element: <AdminProducts /> },
      { path: 'requests', element: <AdminRequests /> },
      { path: 'blocked-ips', element: <AdminBlockedIps /> },
      { path: 'reviews', element: <AdminReviews /> },
      { path: 'users', element: <AdminUsers /> },
      { path: 'users/:id', element: <AdminUserDetail /> },
      { path: 'traffic', element: <AdminTraffic /> },
      { path: 'profit', element: <AdminProfit /> },
      { path: 'blog', element: <AdminBlog /> },
      { path: 'blog/posts/:id', element: <AdminBlogPost /> },
      { path: 'security', element: <AdminSecurity /> },
    ],
  },
  // Private admin sign-in link; the key is checked by the server (admins can't use /login)
  { path: '/admin/access/:key', element: <AdminLogin />, errorElement: <RouteError /> },
  // Private author sign-in link; the key is checked by the server (old /author/login is gone)
  { path: '/author/access/:key', element: <AuthorLogin />, errorElement: <RouteError /> },
  {
    path: '/author',
    element: <Protected role={['author', 'admin']} loginPath="/"><AuthorLayout /></Protected>,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <AuthorHome /> },
      { path: 'posts/:id', element: <AuthorPost /> },
    ],
  },
])
