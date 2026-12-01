import TopBar from '@/components/TopBar';
import HeroOverview from '@/components/HeroOverview';
import InteractiveWorkspaceBridge from '@/components/InteractiveWorkspaceBridge';
import DesignSystemSection from '@/components/DesignSystemSection';
import EngineeringSection from '@/components/EngineeringSection';
import SiteFooter from '@/components/SiteFooter';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F3] text-[#171715]">
      <TopBar />

      <main className="flex-1">
        <HeroOverview />
        <InteractiveWorkspaceBridge />
        <DesignSystemSection />
        <EngineeringSection />
      </main>

      <SiteFooter />
    </div>
  );
}
