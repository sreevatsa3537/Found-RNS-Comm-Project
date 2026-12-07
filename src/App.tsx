import { BrowserRouter, Route, Routes } from "react-router-dom";
import { FoundProvider } from "@/context/FoundContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { ClickSpark } from "@/components/ClickSpark";
import { ScrollToTop } from "@/components/ScrollToTop";
import { SmoothScroll } from "@/components/SmoothScroll";
import LandingPage from "@/pages/LandingPage";
import ExplorePage from "@/pages/ExplorePage";
import ReportPage from "@/pages/ReportPage";
import QRHubPage from "@/pages/QRHubPage";
import DashboardPage from "@/pages/DashboardPage";
import AdminDeskPage from "@/pages/AdminDeskPage";
import ItemDetailPage from "@/pages/ItemDetailPage";
import NotFoundPage from "@/pages/NotFoundPage";

export default function App() {
  return (
    <BrowserRouter>
      <FoundProvider>
        <ScrollToTop />
        <SmoothScroll />
        <ClickSpark>
          <div className="flex min-h-dvh flex-col bg-[#142620] text-[#F3EDE0]">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/explore" element={<ExplorePage />} />
                <Route path="/item/:id" element={<ItemDetailPage />} />
                <Route path="/report" element={<ReportPage />} />
                <Route path="/qr" element={<QRHubPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/admin" element={<AdminDeskPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </main>
            <Footer />
            <MobileBottomNav />
          </div>
        </ClickSpark>
      </FoundProvider>
    </BrowserRouter>
  );
}
