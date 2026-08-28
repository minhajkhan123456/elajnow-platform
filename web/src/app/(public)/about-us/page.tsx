import { Heart, Shield, Users } from "lucide-react";

export default function AboutUsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">About Elajnow</h1>
      <p className="mt-4 text-slate-600">
        Elajnow was founded with a simple mission: make quality medical care accessible to everyone, anywhere,
        without the wait.
      </p>

      <div className="mt-12 grid gap-8 sm:grid-cols-3">
        <div>
          <Heart className="h-8 w-8 text-primary-600" />
          <h2 className="mt-4 font-semibold text-slate-900">Our Mission</h2>
          <p className="mt-2 text-sm text-slate-500">
            To connect patients with the right doctor at the right time, removing barriers to quality healthcare.
          </p>
        </div>
        <div>
          <Shield className="h-8 w-8 text-primary-600" />
          <h2 className="mt-4 font-semibold text-slate-900">Our Values</h2>
          <p className="mt-2 text-sm text-slate-500">
            Trust, privacy, and clinical excellence guide every decision we make.
          </p>
        </div>
        <div>
          <Users className="h-8 w-8 text-primary-600" />
          <h2 className="mt-4 font-semibold text-slate-900">Our Team</h2>
          <p className="mt-2 text-sm text-slate-500">
            A team of clinicians, engineers, and care coordinators dedicated to your wellbeing.
          </p>
        </div>
      </div>
    </div>
  );
}
