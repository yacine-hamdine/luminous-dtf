import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background text-on-background flex min-h-screen flex-col">
      <Header />
      {/* pt-20 clears the fixed 80px header. */}
      <main className="flex-1 pt-20">{children}</main>
      <Footer />
    </div>
  );
}
