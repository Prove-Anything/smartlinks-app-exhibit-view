// The admin side, loaded by admin.html. Its screens are named in app.manifest.json (adminViews).
//
//   opened for one exhibit (productId in the address)  →  how that exhibit is shown
//   opened for the collection                          →  the general settings and the kinds
//   /kinds/:kindKey                                    →  one kind
//   /settings                                          →  the general settings, even while an exhibit is open
import { useEffect } from "react";
import { HashRouter, Routes, Route } from "react-router-dom";
import * as SL from "@proveanything/smartlinks";
import manifest from "../public/app.manifest.json";
import { AppProviders, AppInitialization } from "./App";
import { useAdminContext } from "./hooks/useAdminContext";
import { SettingsHomePage } from "./pages/admin/SettingsHomePage";
import { KindPage } from "./pages/admin/KindPage";
import { ExhibitDisplayPage } from "./pages/admin/ExhibitDisplayPage";
import { BackLink } from "./components/admin/controls";

const Home = () => {
  const { productId } = useAdminContext();
  return productId ? <ExhibitDisplayPage /> : <SettingsHomePage />;
};

/** The general settings, reached from one exhibit's screen: with a way back to it. */
const SettingsFromExhibit = () => {
  const { productId, go } = useAdminContext();
  return (
    <>
      {productId && (
        <div className="mx-auto max-w-5xl px-3 pt-3">
          <BackLink label="Back" onClick={() => go("/")} />
        </div>
      )}
      <SettingsHomePage />
    </>
  );
};

const AdminRoutes = () => {
  // Theme and the SmartLinks API
  AppInitialization();
  const { go } = useAdminContext();

  // Let the host (Studio, the assistant) open a screen by name without reloading the page.
  useEffect(() => {
    try {
      return SL.adminViews.onNavigate(manifest.adminViews as never, (to: { path: string }) => go(to.path));
    } catch {
      return undefined; // an SDK without admin views: the host reloads the frame instead
    }
  }, [go]);

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/settings" element={<SettingsFromExhibit />} />
      <Route path="/kinds/:kindKey" element={<KindPage />} />
      {/* An address this app doesn't know: its first screen, not a dead end. */}
      <Route path="*" element={<Home />} />
    </Routes>
  );
};

export const AdminApp = () => (
  <AppProviders>
    <HashRouter>
      <AdminRoutes />
    </HashRouter>
  </AppProviders>
);
