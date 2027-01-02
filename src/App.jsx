import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import StoreLayout from './components/StoreLayout'
import { Spinner } from './components/ui'
import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductDetails from './pages/ProductDetails'
import { CartPage, Checkout, OrderSuccess, TrackOrder } from './pages/Checkout'
import { About, Contact, FAQ, Page, NotFound } from './pages/Static'

const Invoice = lazy(() => import('./pages/Invoice'))
const acc = () => import('./pages/Account')
const Login = lazy(() => acc().then((m) => ({ default: m.Login })))
const Register = lazy(() => acc().then((m) => ({ default: m.Register })))
const AccountLayout = lazy(() => acc().then((m) => ({ default: m.AccountLayout })))
const AccountHome = lazy(() => acc().then((m) => ({ default: m.AccountHome })))
const AccountOrders = lazy(() => acc().then((m) => ({ default: m.AccountOrders })))
const AccountOrderDetail = lazy(() => acc().then((m) => ({ default: m.AccountOrderDetail })))
const AccountAddresses = lazy(() => acc().then((m) => ({ default: m.AccountAddresses })))
const AccountWishlist = lazy(() => acc().then((m) => ({ default: m.AccountWishlist })))
const AccountProfile = lazy(() => acc().then((m) => ({ default: m.AccountProfile })))

const kit = () => import('./admin/kit')
const sales = () => import('./admin/SalesPages')
const inv = () => import('./admin/InventoryPages')
const L = (loader, name) => lazy(() => loader().then((m) => ({ default: m[name] })))
const AdminLayout = L(kit, 'AdminLayout')
const Dashboard = L(sales, 'Dashboard')
const Products = L(sales, 'Products')
const ProductForm = L(sales, 'ProductForm')
const Orders = L(sales, 'Orders')
const OrderDetail = L(sales, 'OrderDetail')
const OrderCreate = lazy(() => import('./admin/OrderCreate'))
const Customers = L(sales, 'Customers')
const CustomerDetail = L(sales, 'CustomerDetail')
const Inventory = L(inv, 'Inventory')
const PurchaseOrders = L(inv, 'PurchaseOrders')
const PurchaseOrderForm = L(inv, 'PurchaseOrderForm')
const Suppliers = L(inv, 'Suppliers')
const Categories = L(inv, 'Categories')
const Coupons = L(inv, 'Coupons')
const Staff = L(inv, 'Staff')
const Reviews = L(inv, 'Reviews')
const Reports = L(inv, 'Reports')
const SettingsPage = L(inv, 'SettingsPage')
const ContentPage = lazy(() => import('./admin/ContentPage'))

export default function App() {
  return (
    <Suspense fallback={<Spinner className="min-h-[50vh]" />}>
      <Routes>
        <Route element={<StoreLayout />}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="category/:slug" element={<Shop />} />
          <Route path="product/:slug" element={<ProductDetails />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="order-success/:number" element={<OrderSuccess />} />
          <Route path="track-order" element={<TrackOrder />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="faq" element={<FAQ />} />
          <Route path="page/:slug" element={<Page />} />
          <Route path="account" element={<AccountLayout />}>
            <Route index element={<AccountHome />} />
            <Route path="orders" element={<AccountOrders />} />
            <Route path="orders/:id" element={<AccountOrderDetail />} />
            <Route path="addresses" element={<AccountAddresses />} />
            <Route path="wishlist" element={<AccountWishlist />} />
            <Route path="profile" element={<AccountProfile />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="invoice/:id" element={<Invoice />} />
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="products/:id" element={<ProductForm />} />
          <Route path="categories" element={<Categories />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/new" element={<OrderCreate />} />
          <Route path="orders/:id" element={<OrderDetail />} />
          <Route path="customers" element={<Customers />} />
          <Route path="customers/:id" element={<CustomerDetail />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="purchase-orders" element={<PurchaseOrders />} />
          <Route path="purchase-orders/:id" element={<PurchaseOrderForm />} />
          <Route path="suppliers" element={<Suppliers />} />
          <Route path="coupons" element={<Coupons />} />
          <Route path="reviews" element={<Reviews />} />
          <Route path="reports" element={<Reports />} />
          <Route path="content" element={<ContentPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="users" element={<Staff />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
