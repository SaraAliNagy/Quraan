import type { Metadata } from "next";
import type { SupportedLocale } from "@workspace/i18n";

export const metadata: Metadata = { title: "Privacy Policy – Mizan Alhofaz" };

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const isAr = (lang as SupportedLocale) === "ar";

  if (isAr) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-12 prose prose-sm">
        <h1>سياسة الخصوصية</h1>
        <p className="text-muted-foreground text-sm">آخر تحديث: يونيو 2026</p>

        <h2>1. المعلومات التي نجمعها</h2>
        <p>قد نجمع المعلومات التالية عند استخدامك للمنصة:</p>
        <ul>
          <li><strong>معلومات الحساب:</strong> الاسم، البريد الإلكتروني، رقم الهاتف (اختياري) عند التسجيل.</li>
          <li><strong>بيانات الاستخدام:</strong> نتائج الاختبارات، الأسئلة المجاب عليها، وتفضيلات الفلاتر.</li>
          <li><strong>البيانات التقنية:</strong> عنوان IP (لتحديد الدولة تقريباً)، نوع المتصفح، وبيانات استخدام الموقع.</li>
          <li><strong>تسجيل الدخول بجوجل:</strong> عند استخدام تسجيل الدخول بجوجل، نستلم اسمك وعنوان بريدك الإلكتروني فقط من حسابك في جوجل.</li>
        </ul>

        <h2>2. كيف نستخدم معلوماتك</h2>
        <ul>
          <li>تقديم الخدمة وتخصيص تجربة التعلم.</li>
          <li>تحسين المحتوى وتطوير المنصة.</li>
          <li>إرسال إشعارات مهمة تتعلق بحسابك (عبر البريد الإلكتروني فقط عند الضرورة).</li>
          <li>تحليل بيانات الاستخدام لتحسين الخدمة (بشكل إجمالي مجهول الهوية).</li>
        </ul>

        <h2>3. مشاركة البيانات</h2>
        <p>لا نبيع معلوماتك الشخصية لأطراف ثالثة. قد نشارك البيانات فقط في الحالات التالية:</p>
        <ul>
          <li>مزودو الخدمات التقنية اللازمون لتشغيل المنصة.</li>
          <li>الامتثال للمتطلبات القانونية.</li>
        </ul>

        <h2>4. أمان البيانات</h2>
        <p>نستخدم تشفير HTTPS لجميع الاتصالات، وتُخزَّن كلمات المرور مشفرة ولا يمكن الوصول إليها. نطبق إجراءات أمنية للحد من الوصول غير المصرح به إلى بياناتك.</p>

        <h2>5. ملفات تعريف الارتباط (Cookies)</h2>
        <p>نستخدم ملفات تعريف الارتباط الضرورية للمصادقة وتتبع جلسات الاختبار المجهولة. لا نستخدم ملفات تعريف الارتباط للتتبع التسويقي.</p>

        <h2>6. حقوقك</h2>
        <p>يحق لك طلب الاطلاع على بياناتك أو تعديلها أو حذفها بالتواصل معنا عبر البريد الإلكتروني.</p>

        <h2>7. الاتصال</h2>
        <p>للاستفسار عن سياسة الخصوصية، يُرجى التواصل معنا عبر البريد الإلكتروني المتوفر في الموقع.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 prose prose-sm">
      <h1>Privacy Policy</h1>
      <p className="text-muted-foreground text-sm">Last updated: June 2026</p>

      <h2>1. Information We Collect</h2>
      <p>We may collect the following information when you use the Platform:</p>
      <ul>
        <li><strong>Account information:</strong> Name, email address, phone number (optional) upon registration.</li>
        <li><strong>Usage data:</strong> Quiz results, answered questions, and filter preferences.</li>
        <li><strong>Technical data:</strong> IP address (used to approximate country), browser type, and site usage analytics.</li>
        <li><strong>Google Sign-In:</strong> When using Google Sign-In, we receive only your name and email address from your Google account.</li>
      </ul>

      <h2>2. How We Use Your Information</h2>
      <ul>
        <li>Providing and personalizing the learning experience.</li>
        <li>Improving content and developing the Platform.</li>
        <li>Sending important account-related notifications (via email only when necessary).</li>
        <li>Analyzing usage data to improve the service (in aggregate, anonymized form).</li>
      </ul>

      <h2>3. Data Sharing</h2>
      <p>We do not sell your personal information to third parties. We may share data only in these cases:</p>
      <ul>
        <li>Technical service providers necessary to operate the Platform.</li>
        <li>Legal compliance requirements.</li>
      </ul>

      <h2>4. Data Security</h2>
      <p>We use HTTPS encryption for all communications. Passwords are stored hashed and cannot be accessed by anyone. We implement security measures to prevent unauthorized access to your data.</p>

      <h2>5. Cookies</h2>
      <p>We use necessary cookies for authentication and anonymous quiz session tracking. We do not use cookies for marketing tracking.</p>

      <h2>6. Your Rights</h2>
      <p>You have the right to access, correct, or delete your personal data by contacting us via email.</p>

      <h2>7. Cross-Account Protection</h2>
      <p>We support Google's Cross-Account Protection service. If Google notifies us of a security event related to your Google account (such as account hijacking), we will take appropriate action to protect your Mizan Alhofaz account.</p>

      <h2>8. Changes to This Policy</h2>
      <p>We may update this Privacy Policy periodically. We will notify you of significant changes via email or a prominent notice on the Platform.</p>

      <h2>9. Contact</h2>
      <p>For privacy-related questions, please contact us via the email provided on our website.</p>
    </div>
  );
}
