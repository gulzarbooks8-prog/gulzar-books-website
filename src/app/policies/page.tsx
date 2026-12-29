export default function PoliciesPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-serif text-3xl font-semibold">Store, Loan &amp; Privacy Policies</h1>
      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold">Shipping &amp; Returns</h2>
        <p className="text-sm text-zinc-600">Physical books in resalable condition may be returned through your account order page. Refunds are issued to your original payment method after inspection.</p>
      </section>
      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold">Digital Access</h2>
        <p className="text-sm text-zinc-600">Digital PDF and EPUB editions are licensed to your verified Gulzar Books account and delivered via private signed links.</p>
      </section>
      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold">Library Lending</h2>
        <p className="text-sm text-zinc-600">Standard loan periods and renewal limits are configured by the store. Please return copies on time so other readers in the queue can enjoy them.</p>
      </section>
    </div>
  );
}
