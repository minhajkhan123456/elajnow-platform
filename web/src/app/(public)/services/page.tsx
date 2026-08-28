import { MessageSquare, Phone, Video } from "lucide-react";

const methods = [
  { icon: MessageSquare, title: "Chat Consultation", body: "Message a doctor securely at your own pace. Great for follow-ups and non-urgent concerns." },
  { icon: Phone, title: "Audio Consultation", body: "Speak directly with a doctor over a secure audio call." },
  { icon: Video, title: "Video Consultation", body: "Face-to-face video consultations for a more personal, thorough assessment." },
];

const specialties = [
  "General Medicine", "Pediatrics", "Dermatology", "Cardiology", "Homeopathy",
  "Internal Medicine", "Psychiatry", "ENT", "Gynecology", "Orthopedics",
];

export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Our Services</h1>
      <p className="mt-4 max-w-2xl text-slate-600">
        Choose how you&apos;d like to consult and get matched with the right specialist for your needs.
      </p>

      <h2 className="mt-12 text-xl font-semibold text-slate-900">Consultation Methods</h2>
      <div className="mt-6 grid gap-6 sm:grid-cols-3">
        {methods.map((m) => (
          <div key={m.title} className="rounded-xl border border-slate-200 p-6">
            <m.icon className="h-8 w-8 text-primary-600" />
            <h3 className="mt-4 font-semibold text-slate-900">{m.title}</h3>
            <p className="mt-2 text-sm text-slate-500">{m.body}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-12 text-xl font-semibold text-slate-900">Specialties</h2>
      <div className="mt-6 flex flex-wrap gap-3">
        {specialties.map((s) => (
          <span key={s} className="rounded-full bg-primary-50 px-4 py-2 text-sm font-medium text-primary-700">
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}
