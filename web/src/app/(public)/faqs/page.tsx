const faqs = [
  {
    q: "Is Elajnow suitable for emergencies?",
    a: "No. Elajnow is not designed for medical emergencies. If you are experiencing a life-threatening emergency, please contact your local emergency services immediately.",
  },
  {
    q: "How quickly will I be matched with a doctor?",
    a: "Most patients are matched with an available doctor within 15 minutes of completing payment, depending on demand and doctor availability.",
  },
  {
    q: "What consultation methods are available?",
    a: "You can choose chat, audio, or video consultations depending on your preference and comfort.",
  },
  {
    q: "Is my medical information kept private?",
    a: "Yes. All medical data is encrypted and only accessible to your assigned care team.",
  },
  {
    q: "Can I request a homeopathic doctor?",
    a: "Yes, you can indicate a homeopathic preference during the consultation request and we&apos;ll match you accordingly when available.",
  },
  {
    q: "How do I get my prescription?",
    a: "After your consultation is completed, your digital prescription will be available to view and download from your Prescriptions page.",
  },
];

export default function FaqsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Frequently Asked Questions</h1>
      <div className="mt-10 divide-y divide-slate-200">
        {faqs.map((faq) => (
          <div key={faq.q} className="py-6">
            <h2 className="font-semibold text-slate-900">{faq.q}</h2>
            <p className="mt-2 text-slate-600">{faq.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
