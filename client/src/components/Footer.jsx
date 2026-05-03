export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white/80">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="font-display text-base font-bold text-cyprus-deepsea">Cyprus Events</div>
            <p className="text-xs text-slate-500">
              Aggregated daily from local sources. Built with React, Express & MongoDB.
            </p>
          </div>
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} Cyprus Events · A <a href="https://logicboxlab.com" className="underline decoration-dotted hover:text-cyprus-deepsea">LogicBoxLab</a> project · Data refreshes nightly at 02:00 EET
          </p>
        </div>
      </div>
    </footer>
  );
}
