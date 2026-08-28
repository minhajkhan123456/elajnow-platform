import { CheckCircle2 } from "lucide-react";

const steps = [
  {
    title: "1. Tell us what's wrong",
    body: "Sign up and describe your health concern, symptoms, and how long you've had them. You can optionally attach photos or documents.",
  },
  {
    title: "2. Set your preferences",
    body: "Choose your preferred language, whether you'd like a homeopathic doctor, and how you'd like to consult — chat, audio, or video.",
  },
  {
    title: "3. Pay securely",
    body: "Complete a secure payment before joining the queue. You'll only be matched with a doctor after payment is confirmed.",
  },
  {
    title: "4. Get matched with a doctor",
    body: "Our care coordination team matches you with a suitable, available, verified doctor based on your needs.",
  },
  {
    title: "5. Consult online",
    body: "Once your doctor accepts, you'll enter a secure consultation room to chat, call, or video call.",
  },
  {
    title: "6. Receive your prescription",
    body: "After your consultation, your doctor issues a digital prescription with advice and any recommended follow-up.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">How Elajnow Works</h1>
      <p className="mt-4 text-slate-600">
        From describing your concern to receiving your prescription — here&apos;s exactly what to expect.
      </p>
      <div className="mt-10 space-y-8">
        {steps.map((step) => (
          <div key={step.title} className="flex gap-4">
            <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-secondary-600" />
            <div>
              <h2 className="font-semibold text-slate-900">{step.title}</h2>
              <p className="mt-1 text-slate-600">{step.body}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
