// The visitor's side, loaded by index.html. No admin code is imported here, so none of it ships to visitors.
import { HashRouter, Routes, Route } from "react-router-dom";
import { AppProviders, AppInitialization } from "./App";
import { LanguageProvider } from "./i18n";
import { ExhibitPage } from "./pages/ExhibitPage";

const PublicRoutes = () => {
  // Theme and the SmartLinks API
  AppInitialization();

  return (
    <Routes>
      {/* One page, whatever the route: an old or mistyped link still shows the exhibit it names. */}
      <Route path="*" element={<ExhibitPage />} />
    </Routes>
  );
};

export const PublicApp = () => (
  <AppProviders>
    <HashRouter>
      <LanguageProvider>
        <main className="min-h-screen bg-background">
          <PublicRoutes />
        </main>
      </LanguageProvider>
    </HashRouter>
  </AppProviders>
);
