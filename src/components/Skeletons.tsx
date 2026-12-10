/** Placeholders shown the instant a link is clicked, while the server fetches the page. */

function Bar({ className }: { className: string }) {
  return <div className={`skeleton ${className}`} />;
}

export function ListSkeleton({ label }: { label: string }) {
  return (
    <div className="shell py-12 md:py-16" aria-busy="true" aria-label={label}>
      <Bar className="mb-3 h-3 w-24" />
      <Bar className="h-10 w-56" />
      <Bar className="mt-3 h-4 w-40" />
      <div className="mb-6 mt-10 flex flex-col gap-3 sm:flex-row">
        <Bar className="h-11 flex-1" />
        <Bar className="h-11 sm:w-[250px]" />
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="card card-pad flex flex-col gap-3">
            <Bar className="h-7 w-3/4" />
            <Bar className="h-4 w-full" />
            <Bar className="h-4 w-1/2" />
            <Bar className="mt-2 h-5 w-28" />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RecipeSkeleton({ label }: { label: string }) {
  return (
    <div className="shell py-12 md:py-16" aria-busy="true" aria-label={label}>
      <Bar className="h-4 w-24" />
      <Bar className="mt-6 h-3 w-40" />
      <Bar className="mt-3 h-12 w-2/3 max-w-[520px]" />
      <Bar className="mt-3 h-4 w-1/2 max-w-[420px]" />
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
        <div className="flex flex-col gap-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <Bar className="h-20" />
            <Bar className="h-20" />
            <Bar className="h-20" />
          </div>
          <Bar className="h-28" />
          <div className="card card-pad flex flex-col gap-3">
            {Array.from({ length: 7 }, (_, i) => (
              <Bar key={i} className="h-5 w-full" />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <Bar className="h-3 w-32" />
          {Array.from({ length: 4 }, (_, i) => (
            <Bar key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function FormSkeleton({ label }: { label: string }) {
  return (
    <div className="shell max-w-[860px] py-12 md:py-16" aria-busy="true" aria-label={label}>
      <Bar className="h-4 w-28" />
      <Bar className="mt-6 h-3 w-20" />
      <Bar className="mt-3 h-11 w-64" />
      <div className="mt-10 flex flex-col gap-8">
        <Bar className="h-64" />
        <Bar className="h-80" />
      </div>
    </div>
  );
}
