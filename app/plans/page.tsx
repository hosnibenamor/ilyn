import PlansGrid from "@/components/PlansGrid";

export const metadata = { title: "الباقات" };
export const dynamic = "force-dynamic";

export default function Plans() {
  return (
    <section className="band plansband" style={{ borderTop: 0 }}>
      <div className="wrap">
        <div className="ph"><h1 style={{ fontSize: "clamp(36px,5vw,56px)" }}>اختر باقتك</h1>
          <p>المحتوى نفسه في الباقتين. السنوي يُدفع مرة واحدة ويوفّر عليك شهرين. الدفع من رصيد ليبيانا أو المدار أو بالبطاقة المصرفية.</p></div>
        <PlansGrid />
        <p className="mute small" style={{ marginTop: 16 }}>الأسعار بالدينار الليبي. يمكنك إلغاء التجديد في أي وقت من صفحة حسابي.</p>
      </div>
    </section>
  );
}
