export default function Footer() {
  return (
    <footer className="border-t border-neutral-200 bg-white">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p className="text-lg font-bold tracking-tight text-deepNavy">Luminous DTF</p>
          <p className="mt-3 max-w-xs text-sm leading-6 text-neutral-600">
            Direct-to-film printing in Algeria. Custom apparel and transfer films, printed fast and
            delivered nationwide.
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-neutral-500">Contact</p>
          <p className="mt-3 text-sm leading-6 text-neutral-600">
            {/* TODO: replace with real contact details */}
            contact@luminous.dz
            <br />
            +213 550 00 00 00
          </p>
        </div>
      </div>

      <div className="border-t border-neutral-100 py-5 text-center text-xs text-neutral-500">
        © {new Date().getFullYear()} Luminous DTF. All rights reserved.
      </div>
    </footer>
  );
}
