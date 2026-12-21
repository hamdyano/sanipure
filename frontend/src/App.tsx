import { lazy } from "react";
import {
  BrowserRouter as Router,
  Route,
  Routes,
  Navigate,
} from "react-router-dom";
import Layout from "./layouts/Layout";
import ScrollToTop from "./components/shared/ScrollToTop";
import HomePage from "./pages/HomePage";

// Each page below is its own file, downloaded only when someone opens it
// (Layout shows a placeholder meanwhile). The home page is the exception: it
// is where most visits start, so it comes with the first download.
const WhoWeArePage = lazy(() => import("./pages/WhoWeArePage"));
const ProductsPage = lazy(() => import("./pages/ProductsPage"));
const ToiletsCategoriesPage = lazy(() => import("./pages/ToiletsCategoriesPage"));
const ShopToiletsPage = lazy(() => import("./pages/ShopToiletsPage"));
const ToiletProductPage = lazy(() => import("./pages/ToiletProductPage"));
const WashbasinsCategoriesPage = lazy(() => import("./pages/WashbasinsCategoriesPage"));
const ShopWashbasinsPage = lazy(() => import("./pages/ShopWashbasinsPage"));
const WashbasinProductPage = lazy(() => import("./pages/WashbasinProductPage"));
const BathtubsCategoriesPage = lazy(() => import("./pages/BathtubsCategoriesPage"));
const ShopBathtubsPage = lazy(() => import("./pages/ShopBathtubsPage"));
const BathtubProductPage = lazy(() => import("./pages/BathtubProductPage"));
const ConcealedFlushTankCategoriesPage = lazy(() => import("./pages/ConcealedFlushTankCategoriesPage"));
const ConcealedFlushTankProductPage = lazy(() => import("./pages/ConcealedFlushTankProductPage"));
const BathroomCollectionPage = lazy(() => import("./pages/BathroomCollectionPage"));
const PublicBathroomsCategoriesPage = lazy(() => import("./pages/PublicBathroomsCategoriesPage"));
const PublicBathroomsProductPage = lazy(() => import("./pages/PublicBathroomsProductPage"));
const AccessoriesCategoriesPage = lazy(() => import("./pages/AccessoriesCategoriesPage"));
const AccessoriesProductPage = lazy(() => import("./pages/AccessoriesProductPage"));
const ProjectsPage = lazy(() => import("./pages/ProjectsPage"));
const NewsPage = lazy(() => import("./pages/NewsPage"));
const NewsArticlePage = lazy(() => import("./pages/NewsArticlePage"));
const ResourcesPage = lazy(() => import("./pages/ResourcesPage"));
const CatalogsPage = lazy(() => import("./pages/CatalogsPage"));
const FindUsPage = lazy(() => import("./pages/FindUsPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const LeadsReportPage = lazy(() => import("./pages/LeadsReportPage"));

const App = () => {

  return (
    <Router>
      <ScrollToTop />
      <Routes>
        <Route
          path="/"
          element={
            <Layout>
              <HomePage />
            </Layout>
          }
        />
        <Route
          path="/who-we-are"
          element={
            <Layout>
              <WhoWeArePage />
            </Layout>
          }
        />
        <Route
          path="/products"
          element={
            <Layout>
              <ProductsPage />
            </Layout>
          }
        />
        <Route
          path="/products/:category"
          element={
            <Layout>
              <ProductsPage />
            </Layout>
          }
        />
        <Route
          path="/products/toilets/categories"
          element={
            <Layout>
              <ToiletsCategoriesPage />
            </Layout>
          }
        />
        <Route
          path="/products/toilets/shop-toilets"
          element={
            <Layout>
              <ShopToiletsPage />
            </Layout>
          }
        />
        <Route
          path="/products/toilets/shop-toilets/:id"
          element={
            <Layout>
              <ToiletProductPage />
            </Layout>
          }
        />
        <Route
          path="/products/washbasins/categories"
          element={
            <Layout>
              <WashbasinsCategoriesPage />
            </Layout>
          }
        />
        <Route
          path="/products/washbasins/shop-washbasins"
          element={
            <Layout>
              <ShopWashbasinsPage />
            </Layout>
          }
        />
        <Route
          path="/products/washbasins/shop-washbasins/:id"
          element={
            <Layout>
              <WashbasinProductPage />
            </Layout>
          }
        />
        <Route
          path="/products/bathtubs/categories"
          element={
            <Layout>
              <BathtubsCategoriesPage />
            </Layout>
          }
        />
        <Route
          path="/products/bathtubs/shop-bathtubs"
          element={
            <Layout>
              <ShopBathtubsPage />
            </Layout>
          }
        />
        <Route
          path="/products/bathtubs/shop-bathtubs/:id"
          element={
            <Layout>
              <BathtubProductPage />
            </Layout>
          }
        />
        <Route
          path="/products/concealed-flush-tank/categories"
          element={
            <Layout>
              <ConcealedFlushTankCategoriesPage />
            </Layout>
          }
        />
        <Route
          path="/products/concealed-flush-tank/categories/:id"
          element={
            <Layout>
              <ConcealedFlushTankProductPage />
            </Layout>
          }
        />
        <Route
          path="/products/bathroom-collection/categories"
          element={
            <Layout>
              <BathroomCollectionPage />
            </Layout>
          }
        />
        <Route
          path="/products/public-bathrooms/categories"
          element={
            <Layout>
              <PublicBathroomsCategoriesPage />
            </Layout>
          }
        />
        <Route
          path="/products/public-bathrooms/categories/:id"
          element={
            <Layout>
              <PublicBathroomsProductPage />
            </Layout>
          }
        />
        <Route
          path="/products/accessories/categories"
          element={
            <Layout>
              <AccessoriesCategoriesPage />
            </Layout>
          }
        />
        <Route
          path="/products/accessories/categories/:id"
          element={
            <Layout>
              <AccessoriesProductPage />
            </Layout>
          }
        />
        <Route
          path="/projects"
          element={
            <Layout>
              <ProjectsPage />
            </Layout>
          }
        />
        <Route
          path="/news"
          element={
            <Layout>
              <NewsPage />
            </Layout>
          }
        />
        <Route
          path="/news/:slug"
          element={
            <Layout>
              <NewsArticlePage />
            </Layout>
          }
        />
        <Route
          path="/resources"
          element={
            <Layout>
              <ResourcesPage />
            </Layout>
          }
        />
        <Route
          path="/resources/catalogs"
          element={
            <Layout>
              <CatalogsPage />
            </Layout>
          }
        />
        {/* "/find-us" is kept so old links to the Contact Us page still work. */}
        {["/find-us", "/contact-us"].map((path) => (
          <Route
            key={path}
            path={path}
            element={
              <Layout>
                <FindUsPage />
              </Layout>
            }
          />
        ))}
        <Route
          path="/admin"
          element={
            <Layout>
              <AdminPage />
            </Layout>
          }
        />
        <Route
          path="/dashboard"
          element={
            <Layout>
              <DashboardPage />
            </Layout>
          }
        />
        <Route
          path="/dashboard/leads"
          element={
            <Layout>
              <LeadsReportPage />
            </Layout>
          }
        />
        <Route
          path="/profile"
          element={
            <Layout>
              <ProfilePage />
            </Layout>
          }
        />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
};

export default App;
