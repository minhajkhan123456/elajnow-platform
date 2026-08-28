import Link from "next/link";
import { CheckCircle2, MessageSquareText, ShieldCheck, Stethoscope, Video, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const trustPoints = [
  { icon: ShieldCheck, label: "Verified, licensed doctors" },
  { icon: Clock3, label: "Average wait under 15 minutes" },
  { icon: CheckCircle2, label: "Secure & confidential" },
];

const steps = [
  {
    title: "Describe your concern",
    description: "Tell us what's bothering you, your symptoms, and any documents you'd like to share.",
  },
  {
    title: "Get matched instantly",
    description: "We match you with a suitable, available doctor based on your needs and preferences.",
  },
  {
    title: "Consult online",
    description: "Chat, call, or video consult securely from anywhere, on any device.",
  },
  {
    title: "Get your prescription",
    description: "Receive a digital prescription and follow-up advice you can access anytime.",
  },
];

const whyUs = [
  { icon: Stethoscope, title: "Qualified specialists", body: "Every doctor on Elajnow is verified and credentialed across a wide range of specialties." },
  { icon: MessageSquareText, title: "Your way to consult", body: "Choose chat, audio, or video — whatever feels most comfortable for you." },
  { icon: ShieldCheck, title: "Private & secure", body: "Your medical data is encrypted and only accessible to your care team." },
];

const testimonials = [
  { name: "Sara A.", quote: "I was connected with a doctor in under 10 minutes. The whole process felt effortless." },
  { name: "James T.", quote: "Got my prescription the same evening. Incredibly convenient for a busy schedule." },
  { name: "Fatima H.", quote: "Loved being able to choose a homeopathic doctor who spoke my language." },
];

export default function HomePage() {
  return (
    <div>
      <section className="bg-gradient-to-b from-primary-50 to-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                See a doctor online, <span className="text-primary-600">right when you need one.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg text-slate-600">
                Describe your health concern and we&apos;ll match you with a suitable, available doctor for a secure
                chat, audio, or video consultation — no waiting rooms required.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link href="/patient/signup">
                  <Button size="lg">Consult a Doctor Now</Button>
                </Link>
                <Link href="/how-it-works">
                  <Button size="lg" variant="outline">
                    See How it Works
                  </Button>
                </Link>
              </div>
              <div className="mt-10 flex flex-wrap gap-6">
                {trustPoints.map((t) => (
                  <div key={t.label} className="flex items-center gap-2 text-sm font-medium text-slate-600">
                    <t.icon className="h-5 w-5 text-secondary-600" />
                    {t.label}
                  </div>
                ))}
              </div>
            </div>
            <div className="relative mx-auto flex h-80 w-full max-w-md items-center justify-center rounded-3xl bg-primary-600 text-white shadow-xl sm:h-96">
              <Video className="h-24 w-24 opacity-90" />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="text-center text-3xl font-bold text-slate-900">How it Works</h2>
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => (
            <Card key={step.title}>
              <CardContent>
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-primary-600 font-semibold text-white">
                  {i + 1}
                </div>
                <h3 className="font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm text-slate-500">{step.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-bold text-slate-900">Why Choose Elajnow</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {whyUs.map((item) => (
              <div key={item.title} className="rounded-xl bg-white p-6 shadow-sm">
                <item.icon className="h-8 w-8 text-primary-600" />
                <h3 className="mt-4 font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-500">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="text-center text-3xl font-bold text-slate-900">What Patients Say</h2>
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {testimonials.map((t) => (
            <Card key={t.name}>
              <CardContent>
                <p className="text-slate-600">&ldquo;{t.quote}&rdquo;</p>
                <p className="mt-4 font-semibold text-slate-900">{t.name}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-primary-700 py-16">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white">Ready to talk to a doctor?</h2>
          <p className="mt-4 text-primary-100">
            Sign up in minutes and get matched with an available doctor for your consultation.
          </p>
          <Link href="/patient/signup">
            <Button size="lg" variant="secondary" className="mt-8">
              Get Started
            </Button>
          </Link>
          <p className="mt-6 text-xs text-primary-200">
            Elajnow is not intended for medical emergencies. If you are experiencing a life-threatening emergency,
            please call your local emergency services immediately.
          </p>
        </div>
      </section>
    </div>
  );
}
