function PlaceholderPage({ title, description }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-100">
      <h1 className="text-3xl font-bold text-slate-800">
        {title}
      </h1>

      <p className="mt-3 text-slate-500">
        {description}
      </p>
    </div>
  );
}

export default PlaceholderPage;