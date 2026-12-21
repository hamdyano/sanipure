
import { Suspense } from "react";
import Footer from "../components/Footer";
import Header from "../components/Header";
import AuthPromptModal from "../components/AuthPromptModal";
import PageErrorBoundary from "../components/shared/PageErrorBoundary";
//import SearchBar from "../components/SearchBar";

interface Props {
  children: React.ReactNode;
}

const Layout = ({ children }: Props) => {
  return (
    // overflow-x-clip, not overflow-x-hidden: "hidden" makes this div its own
    // scroll box, which breaks the header's `sticky top-0` (it scrolled away
    // with the page instead of reappearing when scrolling stops).
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[oklch(21.8%_0.008_223.9)]">
      <Header />

      <main className="flex-1">
        <PageErrorBoundary>
          {/* Full height, so the footer stays off screen while a page loads. */}
          <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
            {children}
          </Suspense>
        </PageErrorBoundary>
      </main>
      <Footer />
      <AuthPromptModal />
    </div>
  );
};

export default Layout;