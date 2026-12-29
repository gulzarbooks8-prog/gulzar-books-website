export default function FaqPage() {
  const faqs = [
    { q: "How do I access purchased eBooks?", a: "Sign in to your account and visit My Library. Each licensed PDF or EPUB can be downloaded securely with a time-limited link." },
    { q: "How does library borrowing work?", a: "Select a Lending Copy edition on a book page and click Reserve Library Copy. You will be notified when it is ready for pickup at the store desk." },
    { q: "Can I combine print and digital books in one order?", a: "Yes! Digital access is granted automatically once payment is confirmed, while physical items are shipped or held for pickup." },
  ];
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-serif text-3xl font-semibold">Frequently Asked Questions</h1>
      <div className="space-y-4">
        {faqs.map((f) => (
          <div key={f.q} className="clay-surface p-5 space-y-1.5">
            <h2 className="font-serif text-lg font-semibold">{f.q}</h2>
            <p className="text-sm text-zinc-600">{f.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
