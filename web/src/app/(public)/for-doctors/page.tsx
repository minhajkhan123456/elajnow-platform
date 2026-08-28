import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CalendarClock, Globe2, Wallet } from "lucide-react";

const benefits = [
  { icon: CalendarClock, title: "Flexible schedule", body: "Set your own availability and consult from anywhere." },
  { icon: Wallet, title: "Transparent earnings", body: "See your earnings breakdown and payouts in real time." },
  { icon: Globe2, title: "Reach more patients", body: "Consult with patients across regions and languages." },
];

export default function ForDoctorsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Join Elajnow as a Doctor</h1>
      <p className="mt-4 text-slate-600">
        Practice medicine on your own terms. Set your availability, consult from anywhere, and get paid promptly.
      </p>
      <div className="mt-10 grid gap-6 sm:grid-cols-3">
        {benefits.map((b) => (
          <div key={b.title} className="rounded-xl border border-slate-200 p-6">
            <b.icon className="h-8 w-8 text-primary-600" />
            <h3 className="mt-4 font-semibold text-slate-900">{b.title}</h3>
            <p className="mt-2 text-sm text-slate-500">{b.body}</p>
          </div>
        ))}
      </div>
      <Link href="/doctor/apply">
        <Button size="lg" className="mt-10">
          Apply Now
        </Button>
      </Link>
    </div>
  );
}
