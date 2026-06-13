import type { Metadata } from "next";
import type { SupportedLocale } from "@workspace/i18n";

export const metadata: Metadata = { title: "Terms of Service – Mizan Alhofaz" };

export default async function TermsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const isAr = (lang as SupportedLocale) === "ar";

  if (isAr) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-12 prose prose-sm">
        <h1>شروط الخدمة</h1>
        <p className="text-muted-foreground text-sm">آخر تحديث: يونيو 2026</p>

        <h2>1. القبول بالشروط</h2>
        <p>باستخدامك لمنصة ميزان الحفاظ ("المنصة")، فإنك توافق على الالتزام بهذه الشروط والأحكام. إذا كنت لا توافق على أي جزء منها، يُرجى عدم استخدام المنصة.</p>

        <h2>2. وصف الخدمة</h2>
        <p>ميزان الحفاظ هي منصة تعليمية إسلامية تتيح اختبارات تفاعلية مبنية على أسئلة القرآن الكريم، تشمل التفسير والتجويد والحفظ وعلوم القرآن.</p>

        <h2>3. الحساب والتسجيل</h2>
        <p>يمكنك استخدام المنصة دون تسجيل لتجربة الاختبارات. بإنشاء حساب، فأنت مسؤول عن الحفاظ على سرية بيانات الدخول وعن جميع الأنشطة التي تجري تحت حسابك.</p>

        <h2>4. الاستخدام المقبول</h2>
        <p>توافق على عدم استخدام المنصة لأغراض غير مشروعة، وعدم محاولة اختراق الأنظمة، وعدم نشر أي محتوى مسيء أو مضلل.</p>

        <h2>5. الملكية الفكرية</h2>
        <p>جميع المحتويات المنشورة على المنصة (الأسئلة، التصميمات، الشعارات) هي ملكية لميزان الحفاظ ما لم يُنص على خلاف ذلك.</p>

        <h2>6. إخلاء المسؤولية</h2>
        <p>تُقدَّم المنصة "كما هي" دون أي ضمانات. لا نتحمل المسؤولية عن أي أضرار ناجمة عن استخدامها.</p>

        <h2>7. التواصل</h2>
        <p>للاستفسار عن هذه الشروط، تواصل معنا عبر البريد الإلكتروني المتوفر في صفحة التواصل.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 prose prose-sm">
      <h1>Terms of Service</h1>
      <p className="text-muted-foreground text-sm">Last updated: June 2026</p>

      <h2>1. Acceptance of Terms</h2>
      <p>By using the Mizan Alhofaz platform ("Platform"), you agree to be bound by these Terms of Service. If you do not agree to any part of these terms, please do not use the Platform.</p>

      <h2>2. Description of Service</h2>
      <p>Mizan Alhofaz is an Islamic educational platform that provides interactive quizzes based on the Holy Quran, covering topics such as Tafsir (interpretation), Tajweed (recitation rules), Hifz (memorization), and Quran sciences.</p>

      <h2>3. Account & Registration</h2>
      <p>You may use the Platform without registration to try quizzes. By creating an account, you are responsible for maintaining the confidentiality of your login credentials and all activities under your account. You agree to provide accurate information and promptly update it if it changes.</p>

      <h2>4. Acceptable Use</h2>
      <p>You agree not to use the Platform for any unlawful purposes, attempt to gain unauthorized access to systems, upload malicious code, or publish offensive or misleading content.</p>

      <h2>5. Intellectual Property</h2>
      <p>All content published on the Platform (questions, designs, logos) is the property of Mizan Alhofaz unless otherwise stated. You may not reproduce, distribute, or create derivative works without written permission.</p>

      <h2>6. Disclaimer of Warranties</h2>
      <p>The Platform is provided "as is" without warranties of any kind. We do not guarantee uninterrupted access or the accuracy of all content.</p>

      <h2>7. Limitation of Liability</h2>
      <p>To the maximum extent permitted by law, Mizan Alhofaz shall not be liable for any indirect, incidental, or consequential damages arising from your use of the Platform.</p>

      <h2>8. Changes to Terms</h2>
      <p>We may update these Terms at any time. Continued use of the Platform after changes constitutes acceptance of the new Terms.</p>

      <h2>9. Contact</h2>
      <p>For questions about these Terms, contact us via the email provided on our contact page.</p>
    </div>
  );
}
